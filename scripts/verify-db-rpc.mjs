/**
 * Live Postgres RPC & RLS integration check (uses an ephemeral Owner account,
 * verifies atomic BOM reserve/release, unmapped-recipe guard, partial PO receipt,
 * over-receipt guard, and forecast/report RPCs, then cleans up all test rows).
 * Run: node scripts/verify-db-rpc.mjs
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anonKey || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const client = createClient(url, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const tempId = crypto.randomUUID().slice(0, 8);
const testEmail = `rpc-check-${tempId}@berryblush.local`;
const testPass = `Rpc!${crypto.randomUUID()}`;
let testUserId = null;
let tempProdId = null;
const createdOrderIds = [];
let reservedOrderId = null;
let createdPoId = null;
let creamMatId = null;
let receivedCreamQty = 0;

try {
  const { data: ownerRole, error: roleErr } = await admin
    .from("roles")
    .select("id")
    .eq("name", "Owner / Demand Planner")
    .single();
  assert.equal(roleErr, null, roleErr?.message);

  const { data: createdAuth, error: authErr } = await admin.auth.admin.createUser({
    email: testEmail,
    password: testPass,
    email_confirm: true,
    user_metadata: { full_name: "RPC Test Owner" },
  });
  assert.equal(authErr, null, authErr?.message);
  testUserId = createdAuth.user.id;

  const { error: profErr } = await admin.from("users").insert({
    id: testUserId,
    full_name: "RPC Test Owner",
    username: `rpc.owner.${tempId}`,
    email: testEmail,
    role_id: ownerRole.id,
    department: "Verification",
    status: "Active",
  });
  assert.equal(profErr, null, profErr?.message);

  const { error: signInErr } = await client.auth.signInWithPassword({
    email: testEmail,
    password: testPass,
  });
  assert.equal(signInErr, null, signInErr?.message);

  // 1. Unmapped product cannot confirm
  const { data: unmappedProd, error: prodErr } = await client
    .from("products")
    .insert({
      sku: `VERIFY-NOMAP-${tempId}`,
      name: "Unmapped Test Cup",
      variant: "Test",
      cup_size: "12oz",
      category_tag: "Test",
      unit_price: 99,
    })
    .select("id")
    .single();
  assert.equal(prodErr, null, prodErr?.message);
  tempProdId = unmappedProd.id;

  const { data: unmappedOrd, error: uoErr } = await client.rpc("create_order", {
    p_customer_name: "RPC Test Customer",
    p_channel: "Instagram",
    p_scheduled_pickup: "Today",
    p_items: [{ product_id: tempProdId, quantity: 1 }],
  });
  assert.equal(uoErr, null, uoErr?.message);
  createdOrderIds.push(unmappedOrd.order_id);

  const { error: confirmUnmappedErr } = await client.rpc("confirm_order_and_reserve", {
    p_order_id: unmappedOrd.order_id,
    p_deduct_immediately: false,
  });
  assert.ok(confirmUnmappedErr, "Expected unmapped product order confirmation to fail");
  assert.match(confirmUnmappedErr.message, /no recipe BOM configured/i);

  // 2. Mapped product reserve + cancel release restores exact stock
  const { data: classicProd } = await client
    .from("products")
    .select("id")
    .eq("sku", "BB-CUP-12")
    .single();
  const { data: cupBefore } = await client
    .from("materials")
    .select("id, reserved_qty")
    .eq("sku", "PKG-CUP12-04")
    .single();

  const { data: mappedOrd, error: moErr } = await client.rpc("create_order", {
    p_customer_name: "RPC BOM Customer",
    p_channel: "TikTok",
    p_scheduled_pickup: "Today",
    p_items: [{ product_id: classicProd.id, quantity: 2 }],
  });
  assert.equal(moErr, null, moErr?.message);
  createdOrderIds.push(mappedOrd.order_id);

  const { data: reserveRes, error: resErr } = await client.rpc("confirm_order_and_reserve", {
    p_order_id: mappedOrd.order_id,
    p_deduct_immediately: false,
  });
  assert.equal(resErr, null, resErr?.message);
  assert.equal(reserveRes.status, "Confirmed");
  reservedOrderId = mappedOrd.order_id;

  const { data: cupReserved } = await client
    .from("materials")
    .select("reserved_qty")
    .eq("id", cupBefore.id)
    .single();
  assert.equal(Number(cupReserved.reserved_qty), Number(cupBefore.reserved_qty) + 2);

  const { data: cancelRes, error: canErr } = await client.rpc("transition_order_status", {
    p_order_id: mappedOrd.order_id,
    p_target_status: "Cancelled",
  });
  assert.equal(canErr, null, canErr?.message);
  assert.equal(cancelRes.status, "Cancelled");
  reservedOrderId = null;

  const { data: cupReleased } = await client
    .from("materials")
    .select("reserved_qty")
    .eq("id", cupBefore.id)
    .single();
  assert.equal(Number(cupReleased.reserved_qty), Number(cupBefore.reserved_qty));

  // 3. Partial PO receipt + over-receipt rejection
  const { data: creamMat } = await client
    .from("materials")
    .select("id, supplier_id")
    .eq("sku", "RM-CREAM-02")
    .single();
  creamMatId = creamMat.id;

  const { data: poRes, error: poErr } = await client.rpc("create_purchase_order", {
    p_supplier_id: creamMat.supplier_id,
    p_expected_delivery: new Date().toISOString().slice(0, 10),
    p_notes: "RPC self-test PO",
    p_items: [{ material_id: creamMatId, ordered_qty: 2 }],
  });
  assert.equal(poErr, null, poErr?.message);

  const { data: poRow } = await admin
    .from("purchase_orders")
    .select("id")
    .eq("po_number", poRes.po_number)
    .single();
  createdPoId = poRow.id;

  const { data: recRes, error: recErr } = await client.rpc("receive_purchase_order_partial", {
    p_po_id: createdPoId,
    p_items: [{ material_id: creamMatId, receive_qty: 0.5 }],
  });
  assert.equal(recErr, null, recErr?.message);
  assert.equal(recRes.status, "Partially Received");
  receivedCreamQty = 0.5;

  const { error: overRecErr } = await client.rpc("receive_purchase_order_partial", {
    p_po_id: createdPoId,
    p_items: [{ material_id: creamMatId, receive_qty: 2.0 }],
  });
  assert.ok(overRecErr, "Expected over-receipt to fail");
  assert.match(overRecErr.message, /exceeds remaining ordered quantity/i);

  // 4. Uncapped forecast accuracy & report totals RPCs
  const { error: accErr } = await client.rpc("get_forecast_accuracy");
  assert.equal(accErr, null, accErr?.message);
  const { data: totals, error: totErr } = await client.rpc("get_report_totals");
  assert.equal(totErr, null, totErr?.message);
  assert.ok(totals.total_orders >= 10);

  console.log("Live Supabase RPC & RLS checks passed.");
} finally {
  if (reservedOrderId) {
    await client.rpc("transition_order_status", {
      p_order_id: reservedOrderId,
      p_target_status: "Cancelled",
    });
  }
  if (creamMatId && receivedCreamQty > 0) {
    const cleanupNote = `RPC cleanup ${tempId}`;
    await client.rpc("adjust_material_stock", {
      p_material_id: creamMatId,
      p_qty_delta: -receivedCreamQty,
      p_movement_type: "ADJUSTMENT",
      p_note: cleanupNote,
    });
    await admin
      .from("stock_movements")
      .delete()
      .eq("material_id", creamMatId)
      .eq("note", cleanupNote);
  }
  if (createdOrderIds.length > 0) {
    await admin.from("stock_movements").delete().in("reference_id", createdOrderIds);
    await admin.from("orders").delete().in("id", createdOrderIds);
  }
  if (createdPoId) {
    await admin.from("stock_movements").delete().eq("reference_id", createdPoId);
    await admin.from("purchase_orders").delete().eq("id", createdPoId);
  }
  if (tempProdId) {
    await admin.from("products").delete().eq("id", tempProdId);
  }
  if (testUserId) {
    await admin.auth.admin.deleteUser(testUserId);
  }
}
