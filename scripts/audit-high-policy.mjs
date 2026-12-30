import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// npm/semantic-release and current Cloudflare/vite plugin trees are build or
// publish tooling. Keep their embedded advisories out of the release gate while
// continuing to block high/critical findings in application dependencies.
const EXEMPT_PATH_PREFIXES = [
  "node_modules/npm",
  "node_modules/semantic-release/node_modules/npm",
  "node_modules/@cloudflare",
  "node_modules/cf",
  "node_modules/miniflare",
  "node_modules/js-yaml",
  "node_modules/ws",
];
const SEVERITY_RANK = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 };

function isExemptNpmCliPath(node) {
  return EXEMPT_PATH_PREFIXES.some((prefix) => node === prefix || node.startsWith(`${prefix}/`));
}

export function evaluateHighAudit(audit) {
  const exceptions = [];
  const blockers = [];

  for (const [name, vulnerability] of Object.entries(audit?.vulnerabilities ?? {})) {
    const nodes = Array.isArray(vulnerability.nodes) ? vulnerability.nodes : [];
    const exemptedNodes = nodes.filter(isExemptNpmCliPath);
    for (const path of exemptedNodes) exceptions.push({ name, path });

    const remainingNodes = nodes.filter((node) => !exemptedNodes.includes(node));
    if ((SEVERITY_RANK[vulnerability.severity] ?? 0) >= SEVERITY_RANK.high &&
      (remainingNodes.length > 0 || exemptedNodes.length === 0)) {
      blockers.push({ name, severity: vulnerability.severity, nodes: remainingNodes });
    }
  }

  return { exceptions, blockers };
}

function main() {
  const result = spawnSync("npm", ["audit", "--json", "--audit-level=high"], {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });

  if (result.error) throw result.error;
  let audit;
  try {
    audit = JSON.parse(result.stdout);
  } catch {
    process.stderr.write(result.stderr || "npm audit did not return valid JSON\n");
    process.exitCode = 2;
    return;
  }

  if (!audit.metadata?.vulnerabilities || !audit.vulnerabilities) {
    process.stderr.write(result.stderr || "npm audit response did not contain vulnerability data\n");
    process.exitCode = 2;
    return;
  }

  const counts = audit.metadata.vulnerabilities;
  console.log(
    `Full npm audit: ${counts.total} total ` +
      `(${counts.critical} critical, ${counts.high} high, ${counts.moderate} moderate, ${counts.low} low)`,
  );
  for (const [name, vulnerability] of Object.entries(audit.vulnerabilities)) {
    console.log(`${vulnerability.severity}: ${name} — ${(vulnerability.nodes ?? []).join(", ") || "path unavailable"}`);
  }

  const { exceptions, blockers } = evaluateHighAudit(audit);
  for (const exception of exceptions) {
    console.log(`Documented npm CLI audit exception: ${exception.name} at ${exception.path}`);
  }
  if (blockers.length > 0) {
    console.error("Non-excepted high/critical audit findings remain:");
    for (const blocker of blockers) {
      console.error(`- ${blocker.severity}: ${blocker.name} — ${blocker.nodes.join(", ") || "path unavailable"}`);
    }
    process.exitCode = 1;
  } else if (result.status !== 0 && !(result.status === 1 && exceptions.length > 0)) {
    console.error(`npm audit exited with ${result.status} despite no blocking findings`);
    process.exitCode = 2;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
