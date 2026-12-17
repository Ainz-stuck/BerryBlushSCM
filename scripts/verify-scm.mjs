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
import { computeMaterialGaps } from "../lib/planning.ts";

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

// Material gap, MOQ floor, 7-day inbound horizon & lead-time risk math
const gapFixture = {
  forecasts: [{ productId: "p1", adjusted7dUnits: 70 }],
  recipes: [
    {
      product: {
        id: "p1",
        sku: "P1",
        name: "Classic Cup",
        variant: "12oz",
        cupSize: "12oz",
        categoryTag: "Classic",
        unitPrice: 120,
        isActive: true,
      },
      items: [
        {
          id: "r1",
          productId: "p1",
          materialId: "m1",
          materialName: "Cream",
          materialUnit: "kg",
          unitCost: 240,
          qtyPerCup: 0.1,
          subtotal: 24,
          notes: null,
        },
      ],
    },
  ],
  materials: [
    {
      id: "m1",
      name: "Cream",
      unit: "kg",
      supplierId: "s1",
      unitCost: 240,
      onHandQty: 4,
      reservedQty: 1,
      shelfLifeDays: 3,
    },
  ],
  suppliers: [{ id: "s1", vendorName: "Valley Dairy", leadTimeDays: 4, minimumOrderQty: 10 }],
};

// 1) Required 7 kg, available 3 kg, late PO excluded (> horizon) -> short 4 kg, MOQ 10 kg, lateRisk true (4d >= 3d cover)
const [shortGap] = computeMaterialGaps({
  ...gapFixture,
  openInboundPos: [
    {
      expected_delivery: "2026-12-30",
      purchase_order_items: [{ material_id: "m1", ordered_qty: 20, received_qty: 0 }],
    },
  ],
  horizonEndStr: "2026-12-24",
});
assert.equal(shortGap.requiredQty, 7);
assert.equal(shortGap.incomingPoQty, 0);
assert.equal(shortGap.projectedAvailableQty, 3);
assert.equal(shortGap.shortageQty, 4);
assert.equal(shortGap.advisoryOrderQty, 10);
assert.equal(shortGap.lateRisk, true);

// 2) Inbound PO arriving within 7-day horizon covers shortage -> shortage 0, advisory 0
const [coveredGap] = computeMaterialGaps({
  ...gapFixture,
  openInboundPos: [
    {
      expected_delivery: "2026-12-20",
      purchase_order_items: [{ material_id: "m1", ordered_qty: 6, received_qty: 1 }],
    },
  ],
  horizonEndStr: "2026-12-24",
});
assert.equal(coveredGap.incomingPoQty, 5);
assert.equal(coveredGap.projectedAvailableQty, 8);
assert.equal(coveredGap.shortageQty, 0);
assert.equal(coveredGap.advisoryOrderQty, 0);
assert.equal(coveredGap.lateRisk, false);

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
const m0009 = fs.readFileSync(
  path.resolve(process.cwd(), "supabase/migrations/0009_rls_stock_guard_and_planning_fixes.sql"),
  "utf8"
);
const m0010 = fs.readFileSync(
  path.resolve(process.cwd(), "supabase/migrations/0010_security_and_rpc_hardening.sql"),
  "utf8"
);
assert.match(m0003, /u\.status <> 'Inactive'/);
assert.match(m0004, /CREATE OR REPLACE FUNCTION public\.touch_last_login/);
assert.match(m0006, /IF v_role <> 'Owner \/ Demand Planner'/);
assert.match(m0006, /have no recipe BOM configured/);
assert.match(m0008, /purchasing_cancel_pending_pos/);
assert.match(m0008, /DROP POLICY IF EXISTS "order_staff_update_orders"/);
assert.match(m0008, /cannot revert to In Preparation/);
assert.match(m0009, /DROP POLICY IF EXISTS "purchasing_manage_po_items"/);
assert.match(m0009, /DROP POLICY IF EXISTS "staff_insert_orders"/);
assert.match(m0009, /trg_guard_material_stock_columns/);
assert.match(m0009, /Archived promotions cannot be applied/);
assert.match(m0010, /r\.name = 'Supplier'/);
assert.match(m0010, /staff_read_recipes/);
assert.match(m0010, /staff_read_promotions/);
assert.match(m0010, /DROP POLICY IF EXISTS "purchasing_insert_pending_pos"/);
assert.match(m0010, /trg_guard_active_forecast_promotion/);
assert.match(m0010, /'forecast_date', v_today/);

console.log("SCM validation & security checks passed.");
