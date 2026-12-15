import { createClient } from "@/lib/supabase/server";
import type {
  AuthenticatedUser,
  DashboardWorkspaceData,
  DemandForecastRow,
  ForecastAccuracyRow,
  MaterialGapRow,
  MaterialRecord,
  OrderRecord,
  ProductRecipeGroup,
  ProductRecord,
  PromotionRecord,
  PurchaseOrderRecord,
  RoleOption,
  StaffRoleType,
  StaffUserRecord,
  StockMovementRecord,
  SupplierRecord,
} from "@/types";
import { INTERNAL_STAFF_ROLES } from "@/lib/auth";

export async function loadDashboardWorkspace(
  currentUser: AuthenticatedUser
): Promise<DashboardWorkspaceData> {
  const supabase = await createClient();
  const isStaff = INTERNAL_STAFF_ROLES.includes(currentUser.role);
  const isCustomer = currentUser.role === "Customer";
  const isSupplier = currentUser.role === "Supplier";
  const horizonEndStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
  }).format(new Date(Date.now() + 7 * 86400000));

  const [
    productsRes,
    materialsRes,
    recipesRes,
    suppliersRes,
    ordersRes,
    posRes,
    openInboundPosRes,
    movementsRes,
    promotionsRes,
    forecastsRes,
    accuracyRes,
    reportTotalsRes,
    usersRes,
    rolesRes,
  ] = await Promise.all([
    !isSupplier
      ? supabase.from("products").select("*").order("sku")
      : Promise.resolve({ data: [], error: null }),
    !isCustomer
      ? supabase.from("materials").select("*, suppliers(vendor_name)").order("sku")
      : Promise.resolve({ data: [], error: null }),
    isStaff
      ? supabase
          .from("recipes")
          .select("id, product_id, material_id, qty_per_cup, notes, materials(name, unit, unit_cost)")
      : Promise.resolve({ data: [], error: null }),
    !isCustomer
      ? supabase.from("suppliers").select("*").order("vendor_name")
      : Promise.resolve({ data: [], error: null }),
    !isSupplier
      ? supabase
          .from("orders")
          .select("*, order_items(id, product_id, quantity, unit_price, products(name))")
          .order("created_at", { ascending: false })
          .limit(200)
      : Promise.resolve({ data: [], error: null }),
    !isCustomer
      ? supabase
          .from("purchase_orders")
          .select(
            "*, suppliers(vendor_name, lead_time_days), purchase_order_items(id, material_id, ordered_qty, received_qty, unit_cost, materials(name, unit))"
          )
          .order("created_at", { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [], error: null }),
    isStaff
      ? supabase
          .from("purchase_orders")
          .select("expected_delivery, purchase_order_items(material_id, ordered_qty, received_qty)")
          .in("status", ["Approved", "Dispatched", "Partially Received"])
      : Promise.resolve({ data: [], error: null }),
    isStaff
      ? supabase
          .from("stock_movements")
          .select("*, materials(name, unit)")
          .order("created_at", { ascending: false })
          .limit(60)
      : Promise.resolve({ data: [], error: null }),
    isStaff
      ? supabase.from("promotions").select("*, products(name)").order("start_date")
      : Promise.resolve({ data: [], error: null }),
    isStaff
      ? supabase
          .from("demand_forecasts")
          .select("forecast_date")
          .order("forecast_date", { ascending: false })
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    isStaff
      ? supabase.rpc("get_forecast_accuracy")
      : Promise.resolve({ data: [], error: null }),
    isStaff
      ? supabase.rpc("get_report_totals")
      : Promise.resolve({ data: null, error: null }),
    isStaff
      ? supabase
          .from("users")
          .select("*, roles(id, name, scope_description)")
          .order("created_at")
      : Promise.resolve({ data: [], error: null }),
    supabase.from("roles").select("*").order("id"),
  ]);

  const firstError = [
    productsRes.error,
    materialsRes.error,
    recipesRes.error,
    suppliersRes.error,
    ordersRes.error,
    posRes.error,
    openInboundPosRes.error,
    movementsRes.error,
    promotionsRes.error,
    forecastsRes.error,
    accuracyRes.error,
    reportTotalsRes.error,
    usersRes.error,
    rolesRes.error,
  ].find(Boolean);

  if (firstError) {
    throw new Error(`Failed to load supply chain workspace: ${firstError.message}`);
  }

  const products: ProductRecord[] = (productsRes.data ?? []).map((p) => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    variant: p.variant,
    cupSize: p.cup_size,
    categoryTag: p.category_tag,
    unitPrice: Number(p.unit_price),
    isActive: Boolean(p.is_active),
  }));

  const suppliers: SupplierRecord[] = (suppliersRes.data ?? []).map((s) => ({
    id: s.id,
    vendorName: s.vendor_name,
    category: s.category,
    contactPerson: s.contact_person,
    email: s.email,
    phone: s.phone,
    leadTimeDays: Number(s.lead_time_days),
    minimumOrderQty: Number(s.minimum_order_qty),
    unit: s.unit,
    status: s.status,
  }));

  const materials: MaterialRecord[] = (materialsRes.data ?? []).map((m) => {
    const onHand = Number(m.on_hand_qty);
    const reserved = Number(m.reserved_qty);
    const available = Math.max(0, Number((onHand - reserved).toFixed(3)));
    const reorderPt = Number(m.reorder_point);
    const supJoin = Array.isArray(m.suppliers) ? m.suppliers[0] : m.suppliers;

    let status: MaterialRecord["status"] = "In Stock";
    if (available <= reorderPt * 0.65) status = "Critical";
    else if (available <= reorderPt) status = "Reorder Soon";

    return {
      id: m.id,
      sku: m.sku,
      name: m.name,
      category: m.category,
      unit: m.unit,
      onHandQty: onHand,
      reservedQty: reserved,
      availableQty: available,
      reorderPoint: reorderPt,
      maxCapacity: Number(m.max_capacity),
      unitCost: Number(m.unit_cost),
      shelfLifeDays: m.shelf_life_days,
      expiryDate: m.expiry_date,
      batchNumber: m.batch_number,
      supplierId: m.supplier_id,
      supplierName: (supJoin as { vendor_name?: string } | null)?.vendor_name ?? null,
      isSlowMoving: Boolean(m.is_slow_moving),
      status,
    };
  });

  const rawRecipes = recipesRes.data ?? [];
  const recipes: ProductRecipeGroup[] = products.map((product) => {
    const items = rawRecipes
      .filter((r) => r.product_id === product.id)
      .map((r) => {
        const matJoin = Array.isArray(r.materials) ? r.materials[0] : r.materials;
        const unitCost = Number((matJoin as { unit_cost?: number } | null)?.unit_cost ?? 0);
        const qtyPerCup = Number(r.qty_per_cup);
        return {
          id: r.id,
          productId: r.product_id,
          materialId: r.material_id,
          materialName: (matJoin as { name?: string } | null)?.name ?? "Unknown Material",
          materialUnit: (matJoin as { unit?: string } | null)?.unit ?? "unit",
          unitCost,
          qtyPerCup,
          subtotal: Number((qtyPerCup * unitCost).toFixed(2)),
          notes: r.notes,
        };
      });
    const estimatedCost = Number(
      items.reduce((acc, item) => acc + item.subtotal, 0).toFixed(2)
    );
    const marginPercent =
      product.unitPrice > 0
        ? Number((((product.unitPrice - estimatedCost) / product.unitPrice) * 100).toFixed(1))
        : 0;
    return { product, items, estimatedCost, marginPercent };
  });

  const orders: OrderRecord[] = (ordersRes.data ?? []).map((o) => ({
    id: o.id,
    orderCode: o.order_code,
    customerUserId: o.customer_user_id,
    customerName: o.customer_name,
    channel: o.channel,
    scheduledPickup: o.scheduled_pickup,
    status: o.status,
    totalAmount: Number(o.total_amount),
    shortageNote: o.shortage_note,
    createdAt: o.created_at,
    fulfilledAt: o.fulfilled_at,
    items: (o.order_items ?? []).map((oi: {
      id: string;
      product_id: string;
      quantity: number;
      unit_price: number;
      products?: { name?: string } | { name?: string }[];
    }) => {
      const prodJoin = Array.isArray(oi.products) ? oi.products[0] : oi.products;
      return {
        id: oi.id,
        productId: oi.product_id,
        productName: prodJoin?.name ?? "Dessert Cup",
        quantity: Number(oi.quantity),
        unitPrice: Number(oi.unit_price),
      };
    }),
  }));

  const purchaseOrders: PurchaseOrderRecord[] = (posRes.data ?? []).map((po) => {
    const supJoin = Array.isArray(po.suppliers) ? po.suppliers[0] : po.suppliers;
    return {
      id: po.id,
      poNumber: po.po_number,
      supplierId: po.supplier_id,
      vendorName: (supJoin as { vendor_name?: string } | null)?.vendor_name ?? "Supplier",
      leadTimeDays: Number((supJoin as { lead_time_days?: number } | null)?.lead_time_days ?? 2),
      status: po.status,
      orderDate: po.order_date,
      expectedDelivery: po.expected_delivery,
      totalCost: Number(po.total_cost),
      notes: po.notes,
      items: (po.purchase_order_items ?? []).map((poi: {
        id: string;
        material_id: string;
        ordered_qty: number;
        received_qty: number;
        unit_cost: number;
        materials?: { name?: string; unit?: string } | { name?: string; unit?: string }[];
      }) => {
        const matJoin = Array.isArray(poi.materials) ? poi.materials[0] : poi.materials;
        return {
          id: poi.id,
          materialId: poi.material_id,
          materialName: matJoin?.name ?? "Material",
          materialUnit: matJoin?.unit ?? "unit",
          orderedQty: Number(poi.ordered_qty),
          receivedQty: Number(poi.received_qty),
          unitCost: Number(poi.unit_cost),
        };
      }),
    };
  });

  const stockMovements: StockMovementRecord[] = (movementsRes.data ?? []).map((sm) => {
    const matJoin = Array.isArray(sm.materials) ? sm.materials[0] : sm.materials;
    return {
      id: sm.id,
      materialId: sm.material_id,
      materialName: (matJoin as { name?: string } | null)?.name ?? "Material",
      materialUnit: (matJoin as { unit?: string } | null)?.unit ?? "unit",
      movementType: sm.movement_type,
      qtyDelta: Number(sm.qty_delta),
      onHandAfter: Number(sm.on_hand_after),
      reservedAfter: Number(sm.reserved_after),
      note: sm.note,
      createdAt: sm.created_at,
    };
  });

  const promotions: PromotionRecord[] = (promotionsRes.data ?? []).map((pr) => {
    const prodJoin = Array.isArray(pr.products) ? pr.products[0] : pr.products;
    return {
      id: pr.id,
      eventName: pr.event_name,
      startDate: pr.start_date,
      endDate: pr.end_date,
      surgeMultiplier: Number(pr.surge_multiplier),
      targetProductId: pr.target_product_id,
      targetProductName: (prodJoin as { name?: string } | null)?.name ?? null,
      status: pr.status,
      notes: pr.notes,
    };
  });

  const latestForecastDate = forecastsRes.data?.forecast_date ?? null;
  type DbForecastRow = {
    product_id: string;
    operating_days_count?: number;
    last_7d_units?: number;
    daily_moving_avg?: number;
    next_7d_predicted_units?: number;
    adjusted_7d_units?: number;
    promo_id?: string | null;
    confidence_status?: DemandForecastRow["confidenceStatus"];
  };
  let forecastRowsRaw: DbForecastRow[] = [];
  if (isStaff && latestForecastDate) {
    const { data: latestForecastRows, error: latestForecastErr } = await supabase
      .from("demand_forecasts")
      .select("*")
      .eq("forecast_date", latestForecastDate);
    if (latestForecastErr) {
      throw new Error(`Failed to load supply chain workspace: ${latestForecastErr.message}`);
    }
    forecastRowsRaw = (latestForecastRows ?? []) as DbForecastRow[];
  }
  const forecasts: DemandForecastRow[] = products
    .filter((p) => p.isActive)
    .map((p) => {
      const f = forecastRowsRaw.find((row) => row.product_id === p.id);
      const recipeGroup = recipes.find((r) => r.product.id === p.id);
      const recipeSummary = recipeGroup?.items.length
        ? recipeGroup.items
            .map((item) => `${item.materialName} (${item.qtyPerCup} ${item.materialUnit})`)
            .join(", ")
        : p.variant;
      return {
        productId: p.id,
        productName: p.name,
        categoryTag: p.categoryTag,
        recipeSummary,
        operatingDaysCount: Number(f?.operating_days_count ?? 0),
        last7dUnits: Number(f?.last_7d_units ?? 0),
        dailyMovingAvg: Number(f?.daily_moving_avg ?? 0),
        next7dPredictedUnits: Number(f?.next_7d_predicted_units ?? 0),
        adjusted7dUnits: Number(f?.adjusted_7d_units ?? 0),
        promoId: f?.promo_id ?? null,
        confidenceStatus:
          f?.confidence_status ?? "Provisional / Low Confidence",
      };
    });

  const operatingDaysCount = Math.max(
    0,
    ...forecasts.map((f) => f.operatingDaysCount)
  );
  const confidenceStatus =
    operatingDaysCount >= 7
      ? "Verified 7-Day Window"
      : "Provisional / Low Confidence";

  // Uncapped finished 7-day forecast accuracy [forecast_date + 1 .. forecast_date + 7] from Postgres
  const forecastAccuracy: ForecastAccuracyRow[] = (
    (accuracyRes.data ?? []) as {
      period_start: string;
      period_end: string;
      product_id: string;
      product_name: string;
      predicted_units: number;
      actual_units: number;
    }[]
  ).map((row) => {
    const predictedUnits = Number(row.predicted_units ?? 0);
    const actualUnits = Number(row.actual_units ?? 0);
    const varianceUnits = actualUnits - predictedUnits;
    const accuracyPct =
      actualUnits > 0
        ? Number(
            Math.max(0, 100 - (Math.abs(varianceUnits) / actualUnits) * 100).toFixed(1)
          )
        : predictedUnits === 0
        ? 100
        : null;
    return {
      forecastDate: row.period_start,
      periodEndDate: row.period_end,
      productId: row.product_id,
      productName: row.product_name,
      predictedUnits,
      actualUnits,
      varianceUnits,
      accuracyPct,
    };
  });

  const totalsRaw = (reportTotalsRes.data ?? {}) as {
    total_orders?: number;
    stockout_orders?: number;
    total_pos?: number;
    completed_pos?: number;
    spoilage_logs?: number;
    spoilage_units?: number;
  };
  const reportTotals = {
    totalOrders: Number(totalsRaw.total_orders ?? orders.length),
    stockoutOrders: Number(totalsRaw.stockout_orders ?? 0),
    totalPos: Number(totalsRaw.total_pos ?? purchaseOrders.length),
    completedPos: Number(totalsRaw.completed_pos ?? 0),
    spoilageLogs: Number(totalsRaw.spoilage_logs ?? 0),
    spoilageUnits: Number(totalsRaw.spoilage_units ?? 0),
  };
  const activePromoId = forecasts.find((f) => f.promoId)?.promoId ?? null;
  const activePromo = promotions.find((pr) => pr.id === activePromoId);
  const activePromoLabel = activePromo
    ? `${activePromo.eventName} (${activePromo.surgeMultiplier.toFixed(2)}x)`
    : null;

  // Compute live Material Gaps: Required (forecast * BOM) vs Projected Available (OnHand - Reserved + Expected PO Receipts)
  const requiredByMaterial = new Map<string, number>();
  for (const fc of forecasts) {
    const group = recipes.find((r) => r.product.id === fc.productId);
    if (!group) continue;
    for (const item of group.items) {
      const prev = requiredByMaterial.get(item.materialId) ?? 0;
      requiredByMaterial.set(item.materialId, prev + fc.adjusted7dUnits * item.qtyPerCup);
    }
  }

  const incomingByMaterial = new Map<string, number>();
  for (const po of openInboundPosRes.data ?? []) {
    if (po.expected_delivery && po.expected_delivery > horizonEndStr) continue;
    for (const item of po.purchase_order_items ?? []) {
      const remaining = Math.max(
        0,
        Number(item.ordered_qty) - Number(item.received_qty)
      );
      if (remaining > 0) {
        incomingByMaterial.set(
          item.material_id,
          (incomingByMaterial.get(item.material_id) ?? 0) + remaining
        );
      }
    }
  }

  const materialGaps: MaterialGapRow[] = materials.map((mat) => {
    const requiredQty = Number((requiredByMaterial.get(mat.id) ?? 0).toFixed(3));
    const incomingPoQty = Number((incomingByMaterial.get(mat.id) ?? 0).toFixed(3));
    const projectedAvailableQty = Number(
      (mat.onHandQty - mat.reservedQty + incomingPoQty).toFixed(3)
    );
    const shortageQty = Number(Math.max(0, requiredQty - projectedAvailableQty).toFixed(3));
    const sup = suppliers.find((s) => s.id === mat.supplierId);
    const moq = sup?.minimumOrderQty ?? 0;
    const advisoryOrderQty =
      shortageQty > 0 ? Number(Math.max(shortageQty, moq).toFixed(3)) : 0;
    const leadDays = sup?.leadTimeDays ?? null;
    const dailyNeed = requiredQty / 7;
    const daysOfCover = dailyNeed > 0 ? projectedAvailableQty / dailyNeed : Infinity;
    const lateRisk = Boolean(
      shortageQty > 0 && leadDays !== null && leadDays >= daysOfCover
    );

    return {
      materialId: mat.id,
      materialName: mat.name,
      unit: mat.unit,
      supplierId: mat.supplierId,
      supplierName: sup?.vendorName ?? null,
      supplierLeadTimeDays: leadDays,
      minimumOrderQty: moq,
      unitCost: mat.unitCost,
      requiredQty,
      onHandQty: mat.onHandQty,
      reservedQty: mat.reservedQty,
      incomingPoQty,
      projectedAvailableQty,
      shortageQty,
      shelfLifeDays: mat.shelfLifeDays,
      advisoryOrderQty,
      lateRisk,
    };
  });

  const users: StaffUserRecord[] = (usersRes.data ?? []).map((u) => {
    const roleJoin = Array.isArray(u.roles) ? u.roles[0] : u.roles;
    const roleObj = roleJoin as { id?: number; name?: string; scope_description?: string } | null;
    return {
      id: u.id,
      fullName: u.full_name,
      username: u.username,
      email: u.email,
      role: (roleObj?.name ?? "Customer") as StaffRoleType,
      roleId: Number(roleObj?.id ?? u.role_id),
      supplierId: u.supplier_id,
      department: u.department,
      status: u.status,
      lastLoginAt: u.last_login_at,
      permissionsScope: roleObj?.scope_description ?? "",
    };
  });

  const roles: RoleOption[] = (rolesRes.data ?? []).map((r) => ({
    id: r.id,
    name: r.name as StaffRoleType,
    scopeDescription: r.scope_description,
  }));

  return {
    currentUser,
    products,
    materials,
    recipes,
    suppliers,
    orders,
    purchaseOrders,
    stockMovements,
    promotions,
    forecasts,
    forecastAccuracy,
    reportTotals,
    materialGaps,
    users,
    roles,
    operatingDaysCount,
    confidenceStatus,
    activePromoId,
    activePromoLabel,
  };
}
