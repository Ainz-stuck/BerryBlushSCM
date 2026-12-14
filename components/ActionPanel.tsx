"use client";

import React from "react";
import { PlanningActionItem } from "@/types";

interface ActionPanelProps {
  onTriggerAction: (action: PlanningActionItem) => void;
}

export const PLANNING_ACTIONS: PlanningActionItem[] = [
  {
    id: "action-demand",
    label: "Review predicted demand",
    description: "Opens forecast vs. actual comparison and promotional override review",
    previewTitle: "Predicted Demand Inspection & Promo Override Review",
    operationalDetail:
      "Evaluates 7-day moving-average baseline demand against historical completed sales and validates pending school event/holiday promotional multipliers. All promo overrides require manual Demand Planner authorization.",
    keyCheckpoints: [
      "Validate completeness of trailing 7-day daily completed sales",
      "Filter out cancelled, refunded, or duplicate social-media orders",
      "Review and approve manual promotional surge overrides for school events",
    ],
  },
  {
    id: "action-gap",
    label: "Check material gap",
    description: "Runs recipe-based conversion (Planned Cups × Recipe Units per Cup) against usable stock and reservations",
    previewTitle: "Recipe Bill of Materials Gap & Usable Stock Balance",
    operationalDetail:
      "Calculates recipe ingredient conversion: Planned Cups × Recipe Units per Cup. Determines net deficit via formula: Projected Available = On-Hand − Confirmed Reservations + Expected PO Receipts before need date.",
    keyCheckpoints: [
      "Crushed Graham Cracker: 40g-55g per cup base crust requirement",
      "Creamy Filling: 90g-130g dairy blend with 72-hour chilled shelf life",
      "Strawberry Topping: 30g-45g fresh compote with zero shelf-life carryover",
      "Transparent Cups & Dome Lids: 1:1 cup/lid packaging count with 5% safety buffer",
    ],
  },
  {
    id: "action-suppliers",
    label: "Review supplier lead times",
    description: "Compares material need-by dates against supplier delivery lead times to flag late replenishment risks",
    previewTitle: "Supplier Delivery Lead Times & Late Replenishment Audit",
    operationalDetail:
      "Compares material need-by dates against supplier delivery lead times to prevent late stockouts of perishable ingredients and custom transparent packaging.",
    keyCheckpoints: [
      "Valley Dairy Supplies: 24h lead time for whipping & condensed milk blend",
      "Golden Crust Bakery: 48h lead time for bulk crushed honey graham crackers",
      "CrystalPack Containers: 5 business days lead time for custom transparent cups & lids",
      "FreshFarms Strawberry Co.: 24h delivery for freshly harvested strawberries",
    ],
  },
  {
    id: "action-approve",
    label: "Approve purchase order",
    description: "Reviews advisory purchase shortage quantities (max(0, Required − Projected Available)), shelf life, and minimum order sizes for human approval",
    previewTitle: "Purchase Order Approval & Supplier Dispatch",
    operationalDetail:
      "Reviews advisory purchase shortage quantities via formula: Advisory PO = max(0, Required − Projected Available). Enforces human-in-the-loop review for shelf life and supplier minimum order quantities (MOQ).",
    keyCheckpoints: [
      "Enforce advisory shortage formula: max(0, Required − Projected Available)",
      "Verify perishable shelf life constraints (prevent over-ordering dairy & berries)",
      "Reconcile against supplier Minimum Order Quantities (MOQs)",
      "Record generated PO in system ledger for receiving dock verification",
    ],
  },
];

export const ActionPanel: React.FC<ActionPanelProps> = ({ onTriggerAction }) => {
  const renderActionIcon = (id: string) => {
    switch (id) {
      case "action-demand":
        return (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M2 12h5l3 5 4-11 3 6h5" />
          </svg>
        );
      case "action-gap":
        return (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18" />
            <path d="M9 21V9" />
          </svg>
        );
      case "action-suppliers":
        return (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        );
      case "action-approve":
        return (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <section className="action-panel-card" aria-label="Suggested Planning Actions">
      <div className="action-panel-header">
        <div className="action-panel-title-group">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--color-berry)"
            strokeWidth="2.2"
          >
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
          <span className="action-panel-title">Suggested Planning Actions</span>
          <span className="action-panel-subtitle">
            Execute sequential supply chain planning steps based on current forecast signals
          </span>
        </div>
        <span className="panel-chip-pill">Interactive Operational Workflow</span>
      </div>

      <div className="action-buttons-grid">
        {PLANNING_ACTIONS.map((action) => (
          <button
            key={action.id}
            type="button"
            className="action-btn-berry"
            onClick={() => onTriggerAction(action)}
            title={action.description}
          >
            <div className="action-btn-content">
              <span className="action-btn-icon">{renderActionIcon(action.id)}</span>
              <span className="action-btn-label">{action.label}</span>
            </div>
            <span className="action-btn-pill-arrow" aria-hidden="true">
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
};

