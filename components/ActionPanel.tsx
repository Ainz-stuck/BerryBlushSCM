"use client";

import React from "react";
import type { DashboardWorkspaceData, PlanningActionItem } from "@/types";

interface ActionPanelProps {
  workspace: DashboardWorkspaceData;
  onTriggerAction: (action: PlanningActionItem) => void;
}

export const ActionPanel: React.FC<ActionPanelProps> = ({
  workspace,
  onTriggerAction,
}) => {
  const shortages = workspace.materialGaps.filter((g) => g.shortageQty > 0);
  const lateSuppliers = shortages.filter((g) => g.lateRisk);
  const openPos = workspace.purchaseOrders.filter((p) =>
    ["Pending Approval", "Approved", "Dispatched", "Partially Received"].includes(p.status)
  );
  const totalForecast = workspace.forecasts.reduce(
    (sum, r) => sum + (r.adjusted7dUnits || r.next7dPredictedUnits),
    0
  );

  const actions: PlanningActionItem[] = [
    {
      id: "action-demand",
      label: "Review predicted demand",
      description: "Inspect 7-day rolling forecast vs completed sales & promo overrides",
      previewTitle: "Predicted Demand & Promo Override Check",
      operationalDetail: `Live PostgreSQL rollup predicts ${totalForecast} units across ${workspace.operatingDaysCount} valid operating day(s) (${workspace.confidenceStatus}).${
        workspace.activePromoLabel
          ? ` Active override: ${workspace.activePromoLabel}.`
          : " Baseline 1.00x multiplier active."
      }`,
      keyCheckpoints: workspace.forecasts.map(
        (f) => `${f.productName}: ${f.last7dUnits} sold last 7d -> ${f.adjusted7dUnits || f.next7dPredictedUnits} forecast`
      ),
      targetTab: "promotions",
    },
    {
      id: "action-gap",
      label: "Check material gap",
      description: "Run recipe conversion against usable on-hand stock & reservations",
      previewTitle: `Recipe Material Gap (${shortages.length} Shortages)`,
      operationalDetail:
        shortages.length > 0
          ? `Recipe BOM conversion flags ${shortages.length} material deficit(s) where Projected Available (On-Hand − Reserved + Incoming POs) falls below 7-day demand.`
          : "All tracked recipe materials currently cover projected 7-day demand.",
      keyCheckpoints:
        shortages.length > 0
          ? shortages.map(
              (s) =>
                `${s.materialName}: Need ${s.requiredQty} ${s.unit}, Proj Avail ${s.projectedAvailableQty} ${s.unit} (Short ${s.shortageQty} ${s.unit})`
            )
          : ["Zero projected deficits across current BOM materials."],
      targetTab: "inventory",
    },
    {
      id: "action-suppliers",
      label: "Review supplier lead times",
      description: "Compare replenishment need dates against vendor delivery lead times",
      previewTitle: `Supplier Lead Time Check (${lateSuppliers.length} Risk Flags)`,
      operationalDetail:
        lateSuppliers.length > 0
          ? `${lateSuppliers.length} shortage item(s) come from vendors whose lead time exceeds remaining days of stock cover and require early PO release.`
          : "All vendor delivery lead times match current replenishment schedules.",
      keyCheckpoints: workspace.suppliers.map(
        (s) => `${s.vendorName} (${s.category}): ${s.leadTimeDays}d lead time, MOQ ${s.minimumOrderQty} ${s.unit}`
      ),
      targetTab: "suppliers",
    },
    {
      id: "action-approve",
      label: "Approve purchase order",
      description: "Review advisory PO shortage quantities & open replenishment orders",
      previewTitle: `Advisory Purchase Orders (${openPos.length} Open POs)`,
      operationalDetail:
        shortages.length > 0
          ? `Recommended PO quantities calculated as max(shortage, supplier MOQ) for ${shortages.length} deficit material(s).`
          : "No urgent gap POs needed; review open inbound purchase orders.",
      keyCheckpoints:
        shortages.length > 0
          ? shortages.map(
              (s) =>
                `Advisory PO -> ${s.materialName}: Order ${s.advisoryOrderQty} ${s.unit} from ${s.supplierName ?? "Unassigned Vendor"}`
            )
          : openPos.map((po) => `${po.poNumber} (${po.vendorName}): ${po.status}`),
      targetTab: "purchaseOrders",
    },
  ];

  const renderActionIcon = (id: string) => {
    const props = {
      width: 16,
      height: 16,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.35,
      strokeLinecap: "round" as const,
      strokeLinejoin: "round" as const,
      "aria-hidden": true,
    };

    switch (id) {
      case "action-demand":
        return (
          <svg {...props}>
            <path d="M2 12h5l3 5 4-11 3 6h5" />
          </svg>
        );
      case "action-gap":
        return (
          <svg {...props}>
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18" />
            <path d="M9 21V9" />
          </svg>
        );
      case "action-suppliers":
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="9.5" />
            <polyline points="12 7 12 12 16 14" />
          </svg>
        );
      case "action-approve":
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="9.5" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <section className="bezel-shell" aria-label="Suggested Planning Actions">
      <div className="bezel-core action-panel-core">
        <div className="action-panel-header">
          <div className="action-panel-title-group">
            <h2 className="panel-title">Suggested Planning Actions</h2>
            <span className="panel-subtitle">
              Live replenishment signals computed from orders, BOM conversions &amp; open POs
            </span>
          </div>
          <span className="editorial-tag-pill">Planner Workflow</span>
        </div>

        <div className="action-buttons-grid">
          {actions.map((action) => (
            <button
              key={action.id}
              type="button"
              className="action-btn-island"
              onClick={() => onTriggerAction(action)}
              title={action.description}
            >
              <div className="action-btn-content">
                <span className="action-btn-icon">{renderActionIcon(action.id)}</span>
                <span className="action-btn-label">{action.label}</span>
              </div>
              <span className="action-btn-capsule" aria-hidden="true">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="8 7 17 7 17 16" />
                </svg>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
