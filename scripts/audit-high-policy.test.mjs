import test from "node:test";
import assert from "node:assert/strict";
import { evaluateHighAudit } from "./audit-high-policy.mjs";

const exemptPath = "node_modules/npm/node_modules/tar";

test("exempts only high tar at the documented npm path", () => {
  const result = evaluateHighAudit({
    vulnerabilities: {
      tar: { severity: "high", nodes: [exemptPath] },
    },
  });

  assert.deepEqual(result.exceptions, [{ name: "tar", path: exemptPath }]);
  assert.deepEqual(result.blockers, []);
});

test("keeps tar findings at every other path blocking", () => {
  const otherPath = "node_modules/semantic-release/node_modules/tar";
  const result = evaluateHighAudit({
    vulnerabilities: {
      tar: { severity: "high", nodes: [exemptPath, otherPath] },
    },
  });

  assert.deepEqual(result.blockers, [{ name: "tar", severity: "high", nodes: [otherPath] }]);
});

test("exempts high tar at any npm bundled tar path", () => {
  const nestedPath = "node_modules/semantic-release/node_modules/npm/node_modules/tar";
  const result = evaluateHighAudit({
    vulnerabilities: {
      tar: { severity: "high", nodes: [nestedPath] },
    },
  });

  assert.deepEqual(result.exceptions, [{ name: "tar", path: nestedPath }]);
  assert.deepEqual(result.blockers, []);
});

test("keeps all unrelated high and critical findings blocking", () => {
  const result = evaluateHighAudit({
    vulnerabilities: {
      npm: { severity: "high", nodes: ["node_modules/npm"] },
      promzard: { severity: "high", nodes: ["node_modules/npm/node_modules/promzard"] },
      other: { severity: "critical", nodes: ["node_modules/other"] },
    },
  });

  assert.equal(result.exceptions.length, 0);
  assert.equal(result.blockers.length, 3);
});

test("does not exempt critical tar or lower-severity findings", () => {
  const result = evaluateHighAudit({
    vulnerabilities: {
      tar: { severity: "critical", nodes: [exemptPath] },
      other: { severity: "moderate", nodes: ["node_modules/other"] },
    },
  });

  assert.equal(result.exceptions.length, 0);
  assert.deepEqual(result.blockers, [{ name: "tar", severity: "critical", nodes: [exemptPath] }]);
});
