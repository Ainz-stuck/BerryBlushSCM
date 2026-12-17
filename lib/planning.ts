import type {
  DemandForecastRow,
  MaterialGapRow,
  MaterialRecord,
  ProductRecipeGroup,
  SupplierRecord,
} from "@/types";

export interface OpenInboundPoInput {
  expected_delivery: string | null;
  purchase_order_items?:
    | {
        material_id: string;
        ordered_qty: number | string;
        received_qty: number | string;
      }[]
    | null;
}

export function computeMaterialGaps({
  forecasts,
  recipes,
  materials,
  suppliers,
  openInboundPos,
  horizonEndStr,
}: {
  forecasts: Pick<DemandForecastRow, "productId" | "adjusted7dUnits">[];
  recipes: Pick<ProductRecipeGroup, "product" | "items">[];
  materials: Pick<
    MaterialRecord,
    "id" | "name" | "unit" | "supplierId" | "unitCost" | "onHandQty" | "reservedQty" | "shelfLifeDays"
  >[];
  suppliers: Pick<SupplierRecord, "id" | "vendorName" | "leadTimeDays" | "minimumOrderQty">[];
  openInboundPos: OpenInboundPoInput[];
  horizonEndStr: string;
}): MaterialGapRow[] {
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
  for (const po of openInboundPos) {
    if (po.expected_delivery && po.expected_delivery > horizonEndStr) continue;
    for (const item of po.purchase_order_items ?? []) {
      const remaining = Math.max(0, Number(item.ordered_qty) - Number(item.received_qty));
      if (remaining > 0) {
        incomingByMaterial.set(
          item.material_id,
          (incomingByMaterial.get(item.material_id) ?? 0) + remaining
        );
      }
    }
  }

  return materials.map((mat) => {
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
}
