"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import {
  assertEnum,
  requireEmail,
  requireNonNegativeNumber,
  requirePositiveInt,
  requirePositiveNumber,
  requireText,
} from "@/lib/validation";

export interface ActionResponse<T = unknown> {
  ok: boolean;
  error?: string;
  data?: T;
}

function formatActionError(err: unknown): string {
  const msg = err instanceof Error ? err.message : "Operation failed.";
  if (msg.includes("duplicate key value")) {
    return "A record with that unique SKU, email, or code already exists.";
  }
  if (msg.includes("violates foreign key constraint")) {
    return "Cannot delete this record because it is referenced by existing recipes, orders, or audit logs.";
  }
  return msg;
}

async function runAction<T>(fn: () => Promise<T>): Promise<ActionResponse<T>> {
  try {
    const data = await fn();
    revalidatePath("/");
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: formatActionError(err),
    };
  }
}

/* ==========================================================================
   1. Orders & Atomic Recipe Deduction / Reservation
   ========================================================================== */

export async function createOrderAction(input: {
  customerName: string;
  channel: string;
  scheduledPickup: string;
  items: { productId: string; quantity: number }[];
}): Promise<ActionResponse<{ orderCode: string }>> {
  return runAction(async () => {
    const user = await requireRole([
      "Customer",
      "Order Staff",
      "Owner / Demand Planner",
      "Administrator",
    ]);

    const customerName =
      user.role === "Customer"
        ? user.fullName
        : requireText(input.customerName, "Customer name");

    const channel =
      user.role === "Customer"
        ? "Customer Portal"
        : assertEnum(
            input.channel,
            ["Instagram", "TikTok", "Facebook", "Direct Phone", "Customer Portal"] as const,
            "Channel"
          );

    const scheduledPickup = requireText(
      input.scheduledPickup,
      "Pickup / delivery schedule"
    );

    if (!Array.isArray(input.items) || input.items.length === 0) {
      throw new Error("Add at least one dessert cup product to the order.");
    }

    const validatedItems = input.items.map((item) => ({
      productId: requireText(item.productId, "Product"),
      quantity: requirePositiveInt(item.quantity, "Quantity"),
    }));

    const supabase = await createClient();
    const { data, error } = await supabase.rpc("create_order", {
      p_customer_name: customerName,
      p_channel: channel,
      p_scheduled_pickup: scheduledPickup,
      p_items: validatedItems.map((i) => ({
        product_id: i.productId,
        quantity: i.quantity,
      })),
    });

    if (error) throw new Error(error.message);
    return { orderCode: String(data?.order_code ?? "") };
  });
}

export async function confirmOrderAction(
  orderId: string,
  deductImmediately = false
): Promise<
  ActionResponse<{
    ok: boolean;
    status: string;
    shortages: {
      material_name: string;
      unit: string;
      required: number;
      available: number;
      short_by: number;
    }[];
  }>
> {
  return runAction(async () => {
    await requireRole(["Order Staff", "Owner / Demand Planner", "Administrator"]);
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("confirm_order_and_reserve", {
      p_order_id: requireText(orderId, "Order ID"),
      p_deduct_immediately: Boolean(deductImmediately),
    });
    if (error) throw new Error(error.message);
    return data;
  });
}

export async function transitionOrderAction(
  orderId: string,
  targetStatus: "In Preparation" | "Ready for Pickup" | "Fulfilled" | "Cancelled"
): Promise<ActionResponse<{ status: string }>> {
  return runAction(async () => {
    await requireRole([
      "Order Staff",
      "Inventory Staff",
      "Owner / Demand Planner",
      "Administrator",
    ]);
    const validStatus = assertEnum(
      targetStatus,
      ["In Preparation", "Ready for Pickup", "Fulfilled", "Cancelled"] as const,
      "Order status"
    );

    const supabase = await createClient();
    const { data, error } = await supabase.rpc("transition_order_status", {
      p_order_id: requireText(orderId, "Order ID"),
      p_target_status: validStatus,
    });
    if (error) throw new Error(error.message);

    if (validStatus === "Fulfilled") {
      const { error: fcErr } = await supabase.rpc("recompute_demand_forecasts", {
        p_promo_id: null,
        p_clear_promo: false,
      });
      if (fcErr) throw new Error(fcErr.message);
    }

    return data;
  });
}

/* ==========================================================================
   2. Inventory & Material CRUD + Adjustments
   ========================================================================== */

export async function upsertMaterialAction(input: {
  id?: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  onHandQty?: number;
  reorderPoint: number;
  maxCapacity: number;
  unitCost: number;
  shelfLifeDays?: number | null;
  batchNumber?: string;
  supplierId?: string | null;
  isSlowMoving?: boolean;
}): Promise<ActionResponse> {
  return runAction(async () => {
    await requireRole([
      "Inventory Staff",
      "Owner / Demand Planner",
      "Administrator",
    ]);

    const sku = requireText(input.sku, "SKU").toUpperCase();
    const name = requireText(input.name, "Material name");
    const category = assertEnum(
      input.category,
      ["Ingredients", "Packaging", "Finished Goods"] as const,
      "Category"
    );
    const unit = requireText(input.unit, "Unit");
    const reorderPoint = requireNonNegativeNumber(input.reorderPoint, "Reorder point");
    const maxCapacity = requirePositiveNumber(input.maxCapacity, "Max capacity");
    const unitCost = requireNonNegativeNumber(input.unitCost, "Unit cost");
    const shelfLifeDays =
      input.shelfLifeDays === undefined || input.shelfLifeDays === null || String(input.shelfLifeDays) === ""
        ? null
        : requirePositiveInt(input.shelfLifeDays, "Shelf life days");

    const supabase = await createClient();
    const payload: Record<string, unknown> = {
      sku,
      name,
      category,
      unit,
      reorder_point: reorderPoint,
      max_capacity: maxCapacity,
      unit_cost: unitCost,
      supplier_id: input.supplierId || null,
    };

    if (input.shelfLifeDays !== undefined) {
      payload.shelf_life_days = shelfLifeDays;
    }
    if (input.batchNumber !== undefined) {
      payload.batch_number = input.batchNumber.trim() || null;
    }
    if (input.isSlowMoving !== undefined) {
      payload.is_slow_moving = Boolean(input.isSlowMoving);
    }

    if (input.id) {
      const { error } = await supabase
        .from("materials")
        .update(payload)
        .eq("id", input.id);
      if (error) throw new Error(error.message);
    } else {
      const onHandQty = requireNonNegativeNumber(
        input.onHandQty ?? 0,
        "Initial stock"
      );
      const { error } = await supabase.from("materials").insert({
        ...payload,
        on_hand_qty: onHandQty,
      });
      if (error) throw new Error(error.message);
    }
  });
}

export async function deleteMaterialAction(id: string): Promise<ActionResponse> {
  return runAction(async () => {
    await requireRole(["Inventory Staff", "Owner / Demand Planner", "Administrator"]);
    const supabase = await createClient();
    const { error } = await supabase
      .from("materials")
      .delete()
      .eq("id", requireText(id, "Material ID"));
    if (error) {
      throw new Error(
        error.message.includes("foreign key")
          ? "Cannot delete material referenced by active recipes, purchase orders, or stock history."
          : error.message
      );
    }
  });
}

export async function adjustMaterialStockAction(input: {
  materialId: string;
  qtyDelta: number;
  movementType: "ADJUSTMENT" | "SPOILAGE";
  note: string;
}): Promise<ActionResponse> {
  return runAction(async () => {
    await requireRole(["Inventory Staff", "Owner / Demand Planner", "Administrator"]);
    const materialId = requireText(input.materialId, "Material");
    const qtyDelta = Number(input.qtyDelta);
    if (!Number.isFinite(qtyDelta) || qtyDelta === 0) {
      throw new Error("Adjustment quantity must be a non-zero number.");
    }
    const movementType = assertEnum(
      input.movementType,
      ["ADJUSTMENT", "SPOILAGE"] as const,
      "Movement type"
    );
    const note = requireText(input.note, "Audit note");

    const supabase = await createClient();
    const { error } = await supabase.rpc("adjust_material_stock", {
      p_material_id: materialId,
      p_qty_delta: movementType === "SPOILAGE" ? -Math.abs(qtyDelta) : qtyDelta,
      p_movement_type: movementType,
      p_note: note,
    });
    if (error) throw new Error(error.message);
  });
}

/* ==========================================================================
   3. Products & Recipe BOM CRUD
   ========================================================================== */

export async function upsertProductAction(input: {
  id?: string;
  sku: string;
  name: string;
  variant: string;
  cupSize: string;
  categoryTag: string;
  unitPrice: number;
}): Promise<ActionResponse> {
  return runAction(async () => {
    await requireRole(["Owner / Demand Planner", "Administrator"]);
    const payload = {
      sku: requireText(input.sku, "SKU").toUpperCase(),
      name: requireText(input.name, "Product name"),
      variant: requireText(input.variant, "Variant"),
      cup_size: requireText(input.cupSize, "Cup size"),
      category_tag: requireText(input.categoryTag, "Category tag"),
      unit_price: requireNonNegativeNumber(input.unitPrice, "Unit price"),
    };

    const supabase = await createClient();
    const query = input.id
      ? supabase.from("products").update(payload).eq("id", input.id)
      : supabase.from("products").insert(payload);
    const { error } = await query;
    if (error) throw new Error(error.message);
  });
}

export async function deleteProductAction(id: string): Promise<ActionResponse> {
  return runAction(async () => {
    await requireRole(["Owner / Demand Planner", "Administrator"]);
    const supabase = await createClient();
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", requireText(id, "Product ID"));
    if (error) throw new Error(error.message);
  });
}

export async function upsertRecipeItemAction(input: {
  productId: string;
  materialId: string;
  qtyPerCup: number;
  notes?: string;
}): Promise<ActionResponse> {
  return runAction(async () => {
    await requireRole(["Owner / Demand Planner", "Administrator"]);
    const supabase = await createClient();
    const { error } = await supabase.from("recipes").upsert(
      {
        product_id: requireText(input.productId, "Product"),
        material_id: requireText(input.materialId, "Material"),
        qty_per_cup: requirePositiveNumber(input.qtyPerCup, "Quantity per cup"),
        notes: input.notes?.trim() || null,
      },
      { onConflict: "product_id,material_id" }
    );
    if (error) throw new Error(error.message);
  });
}

export async function deleteRecipeItemAction(recipeId: string): Promise<ActionResponse> {
  return runAction(async () => {
    await requireRole(["Owner / Demand Planner", "Administrator"]);
    const supabase = await createClient();
    const { error } = await supabase
      .from("recipes")
      .delete()
      .eq("id", requireText(recipeId, "Recipe item ID"));
    if (error) throw new Error(error.message);
  });
}

/* ==========================================================================
   4. Suppliers & Purchase Orders (Advisory Creation + Partial Receiving)
   ========================================================================== */

export async function upsertSupplierAction(input: {
  id?: string;
  vendorName: string;
  category: string;
  contactPerson: string;
  email: string;
  phone: string;
  leadTimeDays: number;
  minimumOrderQty: number;
  unit: string;
  status: string;
}): Promise<ActionResponse> {
  return runAction(async () => {
    await requireRole(["Purchasing Staff", "Owner / Demand Planner", "Administrator"]);
    const payload = {
      vendor_name: requireText(input.vendorName, "Vendor name"),
      category: assertEnum(
        input.category,
        ["Dairy & Creams", "Bakery Ingredients", "Fruit & Compotes", "Cup Packaging"] as const,
        "Category"
      ),
      contact_person: requireText(input.contactPerson, "Contact person"),
      email: requireEmail(input.email, "Email"),
      phone: requireText(input.phone, "Phone"),
      lead_time_days: Math.trunc(
        requireNonNegativeNumber(input.leadTimeDays, "Lead time days")
      ),
      minimum_order_qty: requireNonNegativeNumber(
        input.minimumOrderQty,
        "Minimum order qty"
      ),
      unit: requireText(input.unit, "Unit"),
      status: assertEnum(
        input.status,
        ["Preferred", "Active", "Backup"] as const,
        "Supplier status"
      ),
    };

    const supabase = await createClient();
    const query = input.id
      ? supabase.from("suppliers").update(payload).eq("id", input.id)
      : supabase.from("suppliers").insert(payload);
    const { error } = await query;
    if (error) throw new Error(error.message);
  });
}

export async function deleteSupplierAction(id: string): Promise<ActionResponse> {
  return runAction(async () => {
    await requireRole(["Purchasing Staff", "Owner / Demand Planner", "Administrator"]);
    const supabase = await createClient();
    const { error } = await supabase
      .from("suppliers")
      .delete()
      .eq("id", requireText(id, "Supplier ID"));
    if (error) throw new Error(error.message);
  });
}

export async function createPurchaseOrderAction(input: {
  supplierId: string;
  expectedDelivery: string;
  notes?: string;
  items: { materialId: string; orderedQty: number }[];
}): Promise<ActionResponse<{ poNumber: string }>> {
  return runAction(async () => {
    await requireRole([
      "Purchasing Staff",
      "Owner / Demand Planner",
      "Administrator",
    ]);

    const supplierId = requireText(input.supplierId, "Supplier");
    const expectedDelivery = requireText(input.expectedDelivery, "Expected delivery date");
    if (!Array.isArray(input.items) || input.items.length === 0) {
      throw new Error("Add at least one material line to the purchase order.");
    }

    const mergedQtyByMaterial = new Map<string, number>();
    for (const item of input.items) {
      const materialId = requireText(item.materialId, "Material");
      const orderedQty = requirePositiveNumber(item.orderedQty, "Order quantity");
      mergedQtyByMaterial.set(
        materialId,
        Number(((mergedQtyByMaterial.get(materialId) ?? 0) + orderedQty).toFixed(3))
      );
    }

    const supabase = await createClient();
    const { data, error } = await supabase.rpc("create_purchase_order", {
      p_supplier_id: supplierId,
      p_expected_delivery: expectedDelivery,
      p_notes: input.notes?.trim() || null,
      p_items: Array.from(mergedQtyByMaterial.entries()).map(
        ([material_id, ordered_qty]) => ({ material_id, ordered_qty })
      ),
    });

    if (error) throw new Error(error.message);
    return { poNumber: String(data?.po_number ?? "") };
  });
}

export async function approvePurchaseOrderAction(poId: string): Promise<ActionResponse> {
  return runAction(async () => {
    const user = await requireRole(["Owner / Demand Planner", "Administrator"]);
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("purchase_orders")
      .update({ status: "Approved", authorized_by: user.id })
      .eq("id", requireText(poId, "PO ID"))
      .eq("status", "Pending Approval")
      .select("id");
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      throw new Error("Purchase order is not awaiting approval.");
    }
  });
}

export async function cancelPurchaseOrderAction(poId: string): Promise<ActionResponse> {
  return runAction(async () => {
    await requireRole(["Purchasing Staff", "Owner / Demand Planner", "Administrator"]);
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("purchase_orders")
      .update({ status: "Cancelled" })
      .eq("id", requireText(poId, "PO ID"))
      .eq("status", "Pending Approval")
      .select("id");
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      throw new Error("Only Pending Approval purchase orders can be cancelled.");
    }
  });
}

export async function supplierAcknowledgePoAction(input: {
  poId: string;
  expectedDelivery?: string;
  note?: string;
}): Promise<ActionResponse> {
  return runAction(async () => {
    await requireRole([
      "Supplier",
      "Purchasing Staff",
      "Owner / Demand Planner",
      "Administrator",
    ]);
    const supabase = await createClient();
    const { error } = await supabase.rpc("supplier_acknowledge_po", {
      p_po_id: requireText(input.poId, "PO ID"),
      p_expected_delivery: input.expectedDelivery?.trim() || null,
      p_note: input.note?.trim() || null,
    });
    if (error) throw new Error(error.message);
  });
}

export async function receivePurchaseOrderAction(input: {
  poId: string;
  items: { materialId: string; receiveQty: number }[];
}): Promise<ActionResponse<{ status: string }>> {
  return runAction(async () => {
    await requireRole([
      "Purchasing Staff",
      "Inventory Staff",
      "Owner / Demand Planner",
      "Administrator",
    ]);
    const validLines = input.items
      .filter((i) => Number(i.receiveQty) > 0)
      .map((i) => ({
        material_id: requireText(i.materialId, "Material"),
        receive_qty: requirePositiveNumber(i.receiveQty, "Receive quantity"),
      }));

    if (validLines.length === 0) {
      throw new Error("Enter at least one positive quantity to receive.");
    }

    const supabase = await createClient();
    const { data, error } = await supabase.rpc("receive_purchase_order_partial", {
      p_po_id: requireText(input.poId, "PO ID"),
      p_items: validLines,
    });
    if (error) throw new Error(error.message);
    return data;
  });
}

/* ==========================================================================
   5. Promotions, Moving-Avg Forecast Overrides & User Governance
   ========================================================================== */

async function isActiveForecastPromo(
  supabase: Awaited<ReturnType<typeof createClient>>,
  promoId: string
): Promise<boolean> {
  const { data: latest } = await supabase
    .from("demand_forecasts")
    .select("forecast_date")
    .order("forecast_date", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!latest?.forecast_date) return false;
  const { data: hit } = await supabase
    .from("demand_forecasts")
    .select("id")
    .eq("forecast_date", latest.forecast_date)
    .eq("promo_id", promoId)
    .limit(1)
    .maybeSingle();
  return Boolean(hit);
}

export async function upsertPromotionAction(input: {
  id?: string;
  eventName: string;
  startDate: string;
  endDate: string;
  surgeMultiplier: number;
  targetProductId?: string | null;
  status: string;
  notes?: string;
}): Promise<ActionResponse> {
  return runAction(async () => {
    const user = await requireRole(["Owner / Demand Planner", "Administrator"]);
    const startDate = requireText(input.startDate, "Start date");
    const endDate = requireText(input.endDate, "End date");
    if (endDate < startDate) {
      throw new Error("End date must be on or after start date.");
    }
    const surgeMultiplier = requirePositiveNumber(
      input.surgeMultiplier,
      "Surge multiplier"
    );
    if (surgeMultiplier < 0.5 || surgeMultiplier > 5) {
      throw new Error("Surge multiplier must be between 0.50 and 5.00.");
    }

    const payload = {
      event_name: requireText(input.eventName, "Event name"),
      start_date: startDate,
      end_date: endDate,
      surge_multiplier: surgeMultiplier,
      target_product_id: input.targetProductId || null,
      status: assertEnum(
        input.status,
        ["Draft", "Upcoming", "Active", "Archived"] as const,
        "Promotion status"
      ),
      approved_by: user.id,
      notes: input.notes?.trim() || null,
    };

    const supabase = await createClient();
    const isActivePromo = input.id
      ? await isActiveForecastPromo(supabase, input.id)
      : false;
    if (isActivePromo && user.role !== "Owner / Demand Planner") {
      throw new Error(
        "Only Owner / Demand Planner can modify a promotion currently applied to the forecast."
      );
    }

    const query = input.id
      ? supabase.from("promotions").update(payload).eq("id", input.id)
      : supabase.from("promotions").insert(payload);
    const { error } = await query;
    if (error) throw new Error(error.message);

    if (input.id && isActivePromo) {
      const isArchiving = payload.status === "Archived";
      const { error: fcErr } = await supabase.rpc("recompute_demand_forecasts", {
        p_promo_id: isArchiving ? null : input.id,
        p_clear_promo: isArchiving,
      });
      if (fcErr) throw new Error(fcErr.message);
    }
  });
}

export async function deletePromotionAction(id: string): Promise<ActionResponse> {
  return runAction(async () => {
    const user = await requireRole(["Owner / Demand Planner", "Administrator"]);
    const promoId = requireText(id, "Promotion ID");
    const supabase = await createClient();
    const isActivePromo = await isActiveForecastPromo(supabase, promoId);
    if (isActivePromo && user.role !== "Owner / Demand Planner") {
      throw new Error(
        "Only Owner / Demand Planner can delete a promotion currently applied to the forecast."
      );
    }

    const { error } = await supabase
      .from("promotions")
      .delete()
      .eq("id", promoId);
    if (error) throw new Error(error.message);

    if (isActivePromo) {
      const { error: fcErr } = await supabase.rpc("recompute_demand_forecasts", {
        p_promo_id: null,
        p_clear_promo: true,
      });
      if (fcErr) throw new Error(fcErr.message);
    }
  });
}

export async function applyForecastOverrideAction(
  promoId: string | null
): Promise<ActionResponse> {
  return runAction(async () => {
    await requireRole(["Owner / Demand Planner"]);
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("recompute_demand_forecasts", {
      p_promo_id: promoId || null,
      p_clear_promo: promoId === null,
    });
    if (error) throw new Error(error.message);
    return data;
  });
}

export async function updateUserRoleAction(input: {
  userId: string;
  roleId: number;
  supplierId?: string | null;
  department: string;
  status: string;
}): Promise<ActionResponse> {
  return runAction(async () => {
    const admin = await requireRole(["Administrator"]);
    const targetUserId = requireText(input.userId, "User ID");
    const targetRoleId = requirePositiveInt(input.roleId, "Role");
    const targetStatus = assertEnum(
      input.status,
      ["Active", "On Shift", "Away", "Inactive"] as const,
      "Status"
    );
    const supabase = await createClient();
    const { data: roleRow } = await supabase
      .from("roles")
      .select("name")
      .eq("id", targetRoleId)
      .maybeSingle();
    if (!roleRow?.name) {
      throw new Error("Selected role not found.");
    }

    if (targetUserId === admin.id) {
      if (targetStatus === "Inactive" || roleRow.name !== "Administrator") {
        throw new Error(
          "Administrators cannot demote or deactivate their own account."
        );
      }
    }

    const isSupplierRole = roleRow.name === "Supplier";
    const linkedSupplierId = isSupplierRole
      ? requireText(input.supplierId, "Linked supplier")
      : null;

    const { error } = await supabase
      .from("users")
      .update({
        role_id: targetRoleId,
        supplier_id: linkedSupplierId,
        department: requireText(input.department, "Department"),
        status: targetStatus,
      })
      .eq("id", targetUserId);
    if (error) throw new Error(error.message);
  });
}
