"use client";

import React from "react";
import { NavItem, StaffRoleType } from "@/types";

interface ModulePlaceholderProps {
  viewItem: NavItem;
  currentRole: StaffRoleType;
  onReturnToForecast: () => void;
}

export const ModulePlaceholder: React.FC<ModulePlaceholderProps> = ({
  viewItem,
  currentRole,
  onReturnToForecast,
}) => {
  const getModuleDetails = (id: string) => {
    switch (id) {
      case "overview":
        return {
          primaryActor: "Owner / Demand Planner",
          trackedEntities: "Executive KPIs, Today's Order Batches, Storage Capacity",
          dataPipeline: "Centralized live feed aggregating all 10 operational modules",
        };
      case "sales":
        return {
          primaryActor: "Order Staff",
          trackedEntities: "Historical daily dessert cup fulfillments, customer transaction logs",
          dataPipeline: "Ingested from direct messages & social e-commerce checkout receipts",
        };
      case "inventory":
        return {
          primaryActor: "Inventory Staff",
          trackedEntities: "Chilled cream batches, crushed graham bins, strawberry compote tubs, cup packs",
          dataPipeline: "Manual stock-take adjustments, batch expiry dates & warehouse bins",
        };
      case "recipes":
        return {
          primaryActor: "Owner / Demand Planner",
          trackedEntities: "Standard 8oz, 12oz, 16oz & 6-Cup Bundle Bill of Materials (BOM)",
          dataPipeline: "Grams of graham crumb, ml of cream, grams of fruit per finished dessert cup",
        };
      case "suppliers":
        return {
          primaryActor: "Purchasing Staff",
          trackedEntities: "Dairy farm vendors, bakery graham suppliers, food-grade transparent cup molders",
          dataPipeline: "Contract lead times, minimum order quantities (MOQ), and price lists",
        };
      case "purchaseOrders":
        return {
          primaryActor: "Purchasing Staff",
          trackedEntities: "Open, in-transit, and received purchase orders for dessert cup components",
          dataPipeline: "PO number, supplier shipping ETA, invoice reconciliation status",
        };
      case "promotions":
        return {
          primaryActor: "Owner / Demand Planner",
          trackedEntities: "School campus sports fests, Mother's Day, Valentine's rush calendar events",
          dataPipeline: "Multiplier coefficients applied over baseline 7-day moving-average predictions",
        };
      case "orders":
        return {
          primaryActor: "Order Staff",
          trackedEntities: "Direct customer dessert pre-orders, pickup schedules, delivery addresses",
          dataPipeline: "Encoded social-media message orders awaiting fulfillment dispatch",
        };
      case "reports":
        return {
          primaryActor: "Administrator & Owner",
          trackedEntities: "Demand forecast accuracy error rate (MAPE), material spoilage, stockout frequency",
          dataPipeline: "Aggregated monthly analytics & cost variance reporting",
        };
      case "users":
        return {
          primaryActor: "Administrator",
          trackedEntities: "5 internal staff roles: Owner, Inventory, Purchasing, Order Staff, Admin",
          dataPipeline: "Role-based access control (RBAC) & audit security logs",
        };
      default:
        return {
          primaryActor: "Internal Staff",
          trackedEntities: "Berry Blush SCM Operating Records",
          dataPipeline: "Operational database synchronization",
        };
    }
  };

  const details = getModuleDetails(viewItem.id);

  return (
    <div className="module-placeholder-container">
      <div className="module-banner-top">
        <div>
          <span className="hero-system-eyebrow">
            Berry Blush SCM Module &bull; {viewItem.id.toUpperCase()}
          </span>
          <h2 className="module-title-h1">{viewItem.label} Workspace</h2>
          <p className="module-desc">{viewItem.description}</p>
        </div>

        <button
          type="button"
          className="module-return-btn"
          onClick={onReturnToForecast}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Return to Demand Forecast (Primary Tab)
        </button>
      </div>

      <div className="module-grid-specs">
        <div className="module-spec-card">
          <span className="module-spec-label">Primary Authorized Role</span>
          <span className="module-spec-val">{details.primaryActor}</span>
        </div>

        <div className="module-spec-card">
          <span className="module-spec-label">Tracked Domain Entities</span>
          <span className="module-spec-val">{details.trackedEntities}</span>
        </div>

        <div className="module-spec-card">
          <span className="module-spec-label">Data Ingestion Pipeline</span>
          <span className="module-spec-val">{details.dataPipeline}</span>
        </div>
      </div>

      <div style={{ backgroundColor: "var(--bg-canvas)", border: "1px dashed var(--border-subtle)", borderRadius: "var(--radius-md)", padding: "32px 24px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
        <div style={{ width: "40px", height: "40px", borderRadius: "50%", backgroundColor: "var(--color-berry-soft)", color: "var(--color-berry)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <h4 style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-slate-800)" }}>
          Awaiting Production Database Connection (MySQL)
        </h4>
        <p style={{ fontSize: "12px", color: "var(--text-slate-500)", maxWidth: "520px" }}>
          Current active role <strong>{currentRole}</strong> is viewing wireframe specifications. Demand Forecasting is currently set as the primary active workspace for supply balance planning.
        </p>
        <button
          type="button"
          onClick={onReturnToForecast}
          style={{ marginTop: "6px", backgroundColor: "var(--color-berry)", color: "#FFFFFF", padding: "8px 18px", borderRadius: "6px", fontSize: "12.5px", fontWeight: 600 }}
        >
          Switch to Demand Forecast Workspace
        </button>
      </div>
    </div>
  );
};

