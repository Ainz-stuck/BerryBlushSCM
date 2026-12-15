/**
 * Assert-based self-check importing real application validation & security rules.
 * Run: node --experimental-strip-types scripts/verify-scm.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  assertEnum,
  requireEmail,
  requireNonNegativeNumber,
  requirePositiveInt,
  requirePositiveNumber,
  requireText,
} from "../lib/validation.ts";

assert.equal(requireText("  Graham  ", "Material"), "Graham");
assert.throws(() => requireText("   ", "Material"));
assert.equal(requireNonNegativeNumber(0, "Price"), 0);
assert.throws(() => requireNonNegativeNumber(-1, "Price"));
assert.equal(requirePositiveNumber("0.25", "Qty"), 0.25);
assert.throws(() => requirePositiveNumber(0, "Qty"));
assert.equal(requirePositiveInt("5", "Qty"), 5);
assert.throws(() => requirePositiveInt("1.5", "Qty"));
assert.throws(() => requirePositiveInt(0, "Qty"));
assert.equal(requireEmail("  Owner@BerryBlush.Local "), "owner@berryblush.local");
assert.throws(() => requireEmail("not-an-email"));
assert.equal(assertEnum("Fulfilled", ["New", "Fulfilled"], "Status"), "Fulfilled");
assert.throws(() => assertEnum("Invalid", ["New", "Fulfilled"], "Status"));

// Security & anti-mock invariants across UI bundles
const uiRoots = ["app", "components"];
const badPattern = /demoPassword|password123|SEED_USER_PASSWORD|SPARKLINE_PATHS|WIREFRAME_KPI_CARDS/i;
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
          `Forbidden credential or mock token found in ${full}`
        );
      }
    }
  };
  walk(path.resolve(process.cwd(), dir));
}

// Security invariants in SQL migrations
const m0003 = fs.readFileSync(
  path.resolve(process.cwd(), "supabase/migrations/0003_security_and_integrity_fixes.sql"),
  "utf8"
);
const m0004 = fs.readFileSync(
  path.resolve(process.cwd(), "supabase/migrations/0004_seed_guard_and_login_audit.sql"),
  "utf8"
);
const m0006 = fs.readFileSync(
  path.resolve(process.cwd(), "supabase/migrations/0006_midterm_compliance_hardening.sql"),
  "utf8"
);
const m0008 = fs.readFileSync(
  path.resolve(process.cwd(), "supabase/migrations/0008_audit_security_and_state_guards.sql"),
  "utf8"
);
assert.match(m0003, /u\.status <> 'Inactive'/);
assert.match(m0004, /CREATE OR REPLACE FUNCTION public\.touch_last_login/);
assert.match(m0006, /IF v_role <> 'Owner \/ Demand Planner'/);
assert.match(m0006, /have no recipe BOM configured/);
assert.match(m0008, /purchasing_cancel_pending_pos/);
assert.match(m0008, /DROP POLICY IF EXISTS "order_staff_update_orders"/);
assert.match(m0008, /cannot revert to In Preparation/);

console.log("SCM validation & security checks passed.");
