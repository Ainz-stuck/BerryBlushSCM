/**
 * Assert-based self-check for validation helpers and security invariants.
 * Run: node scripts/verify-scm.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Inline mirror check of lib/validation rules
const requireText = (v, l) => {
  if (typeof v !== "string" || !v.trim()) throw new Error(`${l} is required.`);
  return v.trim();
};
const requireNonNeg = (v, l) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) throw new Error(`${l} must be >= 0`);
  return n;
};
const requirePosInt = (v, l) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`${l} must be > 0 integer`);
  return n;
};

assert.equal(requireText("  Graham  ", "Material"), "Graham");
assert.throws(() => requireText("   ", "Material"));
assert.equal(requireNonNeg(0, "Price"), 0);
assert.throws(() => requireNonNeg(-1, "Price"));
assert.equal(requirePosInt("5", "Qty"), 5);
assert.throws(() => requirePosInt("1.5", "Qty"));
assert.throws(() => requirePosInt(0, "Qty"));

// Security invariant: no hardcoded demo passwords in client/UI bundles
const uiRoots = ["app", "components"];
const badPattern = /demoPassword|password123|SEED_USER_PASSWORD/i;
for (const dir of uiRoots) {
  const walk = (p) => {
    for (const entry of fs.readdirSync(p, { withFileTypes: true })) {
      const full = path.join(p, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        const src = fs.readFileSync(full, "utf8");
        assert.equal(
          badPattern.test(src),
          false,
          `Hardcoded demo credential token found in ${full}`
        );
      }
    }
  };
  walk(path.resolve(process.cwd(), dir));
}

console.log("SCM validation & UI security checks passed.");
