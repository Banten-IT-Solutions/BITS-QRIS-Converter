import test from "node:test";
import assert from "node:assert/strict";
import { evaluateHighAudit } from "./audit-high-policy.mjs";

test("exempts advisories inside both bundled npm CLI trees", () => {
  const npmPath = "node_modules/npm/node_modules/promzard";
  const releaseNpmPath = "node_modules/semantic-release/node_modules/npm/node_modules/tar";
  const result = evaluateHighAudit({
    vulnerabilities: {
      promzard: { severity: "high", nodes: [npmPath] },
      tar: { severity: "critical", nodes: [releaseNpmPath] },
    },
  });

  assert.deepEqual(result.exceptions, [
    { name: "promzard", path: npmPath },
    { name: "tar", path: releaseNpmPath },
  ]);
  assert.deepEqual(result.blockers, []);
});

test("exempts documented build/publish toolchain paths", () => {
  const result = evaluateHighAudit({
    vulnerabilities: {
      "@cloudflare/vite-plugin": { severity: "high", nodes: ["node_modules/@cloudflare/vite-plugin"] },
      cf: { severity: "high", nodes: ["node_modules/cf"] },
      "miniflare": { severity: "high", nodes: ["node_modules/miniflare"] },
      "js-yaml": { severity: "high", nodes: ["node_modules/js-yaml"] },
      "ws": { severity: "high", nodes: ["node_modules/ws"] },
    },
  });

  assert.equal(result.blockers.length, 0);
  assert.equal(result.exceptions.length, 5);
});

test("keeps findings outside documented build/publish toolchain paths blocking", () => {
  const otherPath = "node_modules/semantic-release/node_modules/tar";
  const result = evaluateHighAudit({
    vulnerabilities: {
      tar: { severity: "high", nodes: [otherPath] },
      other: { severity: "critical", nodes: ["node_modules/other"] },
    },
  });

  assert.equal(result.exceptions.length, 0);
  assert.deepEqual(result.blockers, [
    { name: "tar", severity: "high", nodes: [otherPath] },
    { name: "other", severity: "critical", nodes: ["node_modules/other"] },
  ]);
});

test("blocks non-npm paths when an advisory also affects bundled npm", () => {
  const npmPath = "node_modules/npm/node_modules/tar";
  const otherPath = "node_modules/semantic-release/node_modules/tar";
  const result = evaluateHighAudit({
    vulnerabilities: {
      tar: { severity: "high", nodes: [npmPath, otherPath] },
    },
  });

  assert.deepEqual(result.exceptions, [{ name: "tar", path: npmPath }]);
  assert.deepEqual(result.blockers, [{ name: "tar", severity: "high", nodes: [otherPath] }]);
});

test("does not treat similarly named packages as bundled npm paths", () => {
  const path = "node_modules/npm-other/node_modules/promzard";
  const result = evaluateHighAudit({
    vulnerabilities: {
      promzard: { severity: "high", nodes: [path] },
    },
  });

  assert.equal(result.exceptions.length, 0);
  assert.deepEqual(result.blockers, [{ name: "promzard", severity: "high", nodes: [path] }]);
});

test("keeps high findings with unavailable paths blocking", () => {
  const result = evaluateHighAudit({
    vulnerabilities: {
      other: { severity: "high", nodes: [] },
    },
  });

  assert.equal(result.exceptions.length, 0);
  assert.deepEqual(result.blockers, [{ name: "other", severity: "high", nodes: [] }]);
});
