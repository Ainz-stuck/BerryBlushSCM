/**
 * Live Postgres RPC & RLS integration check (uses an ephemeral Owner account,
 * verifies atomic BOM reserve/release, unmapped-recipe guard, partial PO receipt,
 * over-receipt guard, and forecast/report RPCs, then cleans up all test rows).
 * Run: node scripts/verify-db-rpc.mjs
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { loadEnvLocal } from "./env.mjs";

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
const createdUserIds = [];
let tempProdId = null;
const createdOrderIds = [];
let reservedOrderId = null;
const createdPoIds = [];
const createdPromoIds = [];
let creamMatId = null;
let receivedCreamQty = 0;

async function createEphemeralClient(roleName, suffix, status = "Active", supplierId = null) {
  const { data: roleRow, error: roleErr } = await admin
    .from("roles")
    .select("id")
    .eq("name", roleName)
    .single();
  assert.equal(roleErr, null, roleErr?.message);

  const email = `rpc-${suffix}-${tempId}@berryblush.local`;
  const { data: authRes, error: authErr } = await admin.auth.admin.createUser({
    email,
    password: testPass,
    email_confirm: true,
    user_metadata: { full_name: `RPC ${roleName}` },
  });
  assert.equal(authErr, null, authErr?.message);
  createdUserIds.push(authRes.user.id);

  const { error: profErr } = await admin.from("users").insert({
    id: authRes.user.id,
    full_name: `RPC ${roleName}`,
    username: `rpc.${suffix}.${tempId}`,
    email,
    role_id: roleRow.id,
    supplier_id: supplierId,
    department: "Verification",
    status,
  });
  assert.equal(profErr, null, profErr?.message);

  const roleClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error: signInErr } = await roleClient.auth.signInWithPassword({
    email,
    password: testPass,
  });
  assert.equal(signInErr, null, signInErr?.message);
  return { roleClient, userId: authRes.user.id };
}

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
  createdUserIds.push(createdAuth.user.id);

  const { error: profErr } = await admin.from("users").insert({
    id: createdAuth.user.id,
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

  // Verify direct orders table UPDATE is blocked by RLS even for Owner/Staff
  const { data: directOrdRows } = await client
    .from("orders")
    .update({ status: "Fulfilled" })
    .eq("id", mappedOrd.order_id)
    .select("id");
  assert.equal((directOrdRows ?? []).length, 0, "Direct orders UPDATE must be blocked by RLS");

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

  // 2b. Verify forward-only order transitions (block backward & no-op transitions)
  const { data: progOrd, error: poOrdErr } = await client.rpc("create_order", {
    p_customer_name: "RPC Forward Guard Customer",
    p_channel: "Instagram",
    p_scheduled_pickup: "Today",
    p_items: [{ product_id: classicProd.id, quantity: 1 }],
  });
  assert.equal(poOrdErr, null, poOrdErr?.message);
  createdOrderIds.push(progOrd.order_id);

  const { error: prepErr } = await client.rpc("confirm_order_and_reserve", {
    p_order_id: progOrd.order_id,
    p_deduct_immediately: true,
  });
  assert.equal(prepErr, null, prepErr?.message);

  const { error: noopErr } = await client.rpc("transition_order_status", {
    p_order_id: progOrd.order_id,
    p_target_status: "In Preparation",
  });
  assert.ok(noopErr, "No-op order transition must fail");

  const { error: readyErr } = await client.rpc("transition_order_status", {
    p_order_id: progOrd.order_id,
    p_target_status: "Ready for Pickup",
  });
  assert.equal(readyErr, null, readyErr?.message);

  const { error: backwardErr } = await client.rpc("transition_order_status", {
    p_order_id: progOrd.order_id,
    p_target_status: "In Preparation",
  });
  assert.ok(backwardErr, "Backward order transition must fail");
  assert.match(backwardErr.message, /cannot revert to In Preparation/i);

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
  createdPoIds.push(poRow.id);

  const { data: recRes, error: recErr } = await client.rpc("receive_purchase_order_partial", {
    p_po_id: poRow.id,
    p_items: [{ material_id: creamMatId, receive_qty: 0.5 }],
  });
  assert.equal(recErr, null, recErr?.message);
  assert.equal(recRes.status, "Partially Received");
  receivedCreamQty = 0.5;

  const { error: overRecErr } = await client.rpc("receive_purchase_order_partial", {
    p_po_id: poRow.id,
    p_items: [{ material_id: creamMatId, receive_qty: 2.0 }],
  });
  assert.ok(overRecErr, "Expected over-receipt to fail");
  assert.match(overRecErr.message, /exceeds remaining ordered quantity/i);

  // 4. Cross-role RLS & inactive account guards
  const { roleClient: purchasingClient } = await createEphemeralClient("Purchasing Staff", "purch");
  const { data: pendingPoRes, error: pendingPoErr } = await purchasingClient.rpc("create_purchase_order", {
    p_supplier_id: creamMat.supplier_id,
    p_expected_delivery: new Date().toISOString().slice(0, 10),
    p_notes: "Purchasing pending test",
    p_items: [{ material_id: creamMatId, ordered_qty: 1 }],
  });
  assert.equal(pendingPoErr, null, pendingPoErr?.message);
  const { data: pendingPoRow } = await admin
    .from("purchase_orders")
    .select("id")
    .eq("po_number", pendingPoRes.po_number)
    .single();
  createdPoIds.push(pendingPoRow.id);

  const { error: selfDispatchErr, data: selfDispatchRows } = await purchasingClient
    .from("purchase_orders")
    .update({ status: "Dispatched" })
    .eq("id", pendingPoRow.id)
    .select("id");
  assert.ok(selfDispatchErr || (selfDispatchRows ?? []).length === 0, "Purchasing Staff must not self-dispatch PO");

  const { data: cancelPoRows, error: cancelPoErr } = await purchasingClient
    .from("purchase_orders")
    .update({ status: "Cancelled" })
    .eq("id", pendingPoRow.id)
    .select("status");
  assert.equal(cancelPoErr, null, cancelPoErr?.message);
  assert.equal(cancelPoRows?.[0]?.status, "Cancelled");

  // 4b. Verify 0009 RLS & stock mutation guards (PO items, direct order insert, direct stock edit, user PII isolation, archived promo)
  const { data: tamperedPoItems, error: tamperPoItemsErr } = await purchasingClient
    .from("purchase_order_items")
    .update({ ordered_qty: 999 })
    .eq("po_id", poRow.id)
    .select("id");
  assert.ok(
    tamperPoItemsErr || (tamperedPoItems ?? []).length === 0,
    "Purchasing Staff must not directly modify purchase_order_items"
  );

  const { roleClient: orderStaffClient } = await createEphemeralClient("Order Staff", "ordstaff");
  const { error: directOrderInsertErr } = await orderStaffClient.from("orders").insert({
    order_code: `FAKE-${tempId}`,
    customer_name: "Bypass Attempt",
    channel: "Instagram",
    status: "Fulfilled",
    total_amount: 0,
  });
  assert.ok(directOrderInsertErr, "Order Staff must not directly insert into orders table");

  const { data: leakedUsers } = await orderStaffClient.from("users").select("id");
  assert.equal((leakedUsers ?? []).length, 1, "Order Staff must only read their own users row");

  const { roleClient: invStaffClient } = await createEphemeralClient("Inventory Staff", "invstaff");
  const { error: directStockUpdateErr } = await invStaffClient
    .from("materials")
    .update({ on_hand_qty: 9999 })
    .eq("id", creamMatId);
  assert.ok(directStockUpdateErr, "Inventory Staff must not directly mutate on_hand_qty");

  const { data: archivedPromo, error: archPromoErr } = await client
    .from("promotions")
    .insert({
      event_name: `Archived Test ${tempId}`,
      start_date: "2026-01-01",
      end_date: "2026-01-02",
      surge_multiplier: 1.5,
      status: "Archived",
    })
    .select("id")
    .single();
  assert.equal(archPromoErr, null, archPromoErr?.message);
  createdPromoIds.push(archivedPromo.id);

  const { error: applyArchErr } = await client.rpc("recompute_demand_forecasts", {
    p_promo_id: archivedPromo.id,
    p_clear_promo: false,
  });
  assert.ok(applyArchErr, "Archived promotion must be rejected by recompute_demand_forecasts");
  assert.match(applyArchErr.message, /Archived promotions cannot be applied/i);

  const { roleClient: customerClient } = await createEphemeralClient(
    "Customer",
    "cust",
    "Active",
    creamMat.supplier_id
  );
  const { data: otherOrders } = await customerClient
    .from("orders")
    .select("id")
    .eq("id", mappedOrd.order_id);
  assert.equal((otherOrders ?? []).length, 0, "Customer must not read another user's order");

  // Verify 0010 RLS hardening: Customer cannot read recipes, promotions, or stale-linked supplier POs
  const { data: leakedRecipes } = await customerClient.from("recipes").select("id");
  assert.equal((leakedRecipes ?? []).length, 0, "Customer must not read recipes");
  const { data: leakedPromos } = await customerClient.from("promotions").select("id");
  assert.equal((leakedPromos ?? []).length, 0, "Customer must not read promotions");
  const { data: staleSupPos } = await customerClient.from("purchase_orders").select("id");
  assert.equal((staleSupPos ?? []).length, 0, "Customer with stale supplier_id must not read supplier POs");

  const { error: directPoInsertErr } = await purchasingClient.from("purchase_orders").insert({
    po_number: `FAKE-PO-${tempId}`,
    supplier_id: creamMat.supplier_id,
    status: "Pending Approval",
    total_cost: 0,
  });
  assert.ok(directPoInsertErr, "Purchasing Staff must not directly insert empty POs");

  const { roleClient: inactiveClient } = await createEphemeralClient("Order Staff", "inactive", "Inactive");
  const { error: inactiveRpcErr } = await inactiveClient.rpc("confirm_order_and_reserve", {
    p_order_id: mappedOrd.order_id,
    p_deduct_immediately: false,
  });
  assert.ok(inactiveRpcErr, "Inactive staff account must be blocked by RPCs");

  const { data: otherSup } = await admin
    .from("suppliers")
    .select("id")
    .neq("id", creamMat.supplier_id)
    .limit(1)
    .single();
  assert.ok(otherSup?.id, "Expected at least two suppliers to test vendor isolation");
  const { roleClient: otherSupplierClient } = await createEphemeralClient(
    "Supplier",
    "sup",
    "Active",
    otherSup.id
  );
  const { data: foreignPoRows } = await otherSupplierClient
    .from("purchase_orders")
    .select("id")
    .eq("id", poRow.id);
  assert.equal((foreignPoRows ?? []).length, 0, "Supplier must not read another vendor's PO");
  const { error: foreignDispatchErr } = await otherSupplierClient.rpc("supplier_acknowledge_po", {
    p_po_id: poRow.id,
  });
  assert.ok(foreignDispatchErr, "Supplier must not dispatch another vendor's PO");
  assert.match(foreignDispatchErr.message, /another supplier/i);

  const { roleClient: adminRoleClient } = await createEphemeralClient("Administrator", "adm");
  const { error: adminPromoErr } = await adminRoleClient.rpc("recompute_demand_forecasts", {
    p_promo_id: null,
    p_clear_promo: true,
  });
  assert.ok(adminPromoErr, "Non-Owner role must not modify forecast promotion overrides");
  assert.match(adminPromoErr.message, /only Owner \/ Demand Planner/i);

  // 5. Uncapped forecast accuracy & report totals RPCs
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
    // Restore any on_hand deductions caused by forward-transition test orders
    const { data: deductedMoves } = await admin
      .from("stock_movements")
      .select("material_id, qty_delta")
      .in("reference_id", createdOrderIds)
      .eq("movement_type", "DEDUCT_PRODUCTION");
    for (const mv of deductedMoves ?? []) {
      const { data: matRow } = await admin
        .from("materials")
        .select("on_hand_qty")
        .eq("id", mv.material_id)
        .single();
      if (matRow) {
        await admin
          .from("materials")
          .update({ on_hand_qty: Number(matRow.on_hand_qty) + Math.abs(Number(mv.qty_delta)) })
          .eq("id", mv.material_id);
      }
    }
    await admin.from("stock_movements").delete().in("reference_id", createdOrderIds);
    await admin.from("orders").delete().in("id", createdOrderIds);
  }
  if (createdPoIds.length > 0) {
    await admin.from("stock_movements").delete().in("reference_id", createdPoIds);
    await admin.from("purchase_orders").delete().in("id", createdPoIds);
  }
  if (createdPromoIds.length > 0) {
    await admin.from("promotions").delete().in("id", createdPromoIds);
  }
  if (tempProdId) {
    await admin.from("products").delete().eq("id", tempProdId);
  }
  for (const uid of createdUserIds) {
    await admin.auth.admin.deleteUser(uid);
  }
}
