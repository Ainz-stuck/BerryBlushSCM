"use client";

import React from "react";
import { MOCK_SUPPLIERS } from "@/data/mockData";

export const SuppliersView: React.FC = () => {
  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1" y="3" width="15" height="13" rx="2" />
              <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
              <circle cx="5.5" cy="18.5" r="2.5" />
              <circle cx="18.5" cy="18.5" r="2.5" />
            </svg>
            Suppliers &amp; Packaging Vendors
          </h2>
          <span className="module-header-subtitle">
            Vendor lead times, minimum order quantities (MOQ), and reliability metrics for replenishment planning
          </span>
        </div>
      </div>

      <div className="suppliers-grid">
        {MOCK_SUPPLIERS.map((sup) => (
          <div key={sup.id} className="supplier-card">
            <div className="supplier-card-header">
              <div>
                <h3 className="supplier-name">{sup.vendorName}</h3>
                <span style={{ fontSize: "11.5px", color: "var(--color-berry-deep)", fontWeight: 600 }}>
                  {sup.category}
                </span>
              </div>
              <span className={`status-pill ${sup.status === "Preferred" ? "status-instock" : "status-preferred"}`}>
                {sup.status}
              </span>
            </div>

            <div className="supplier-specs-grid">
              <div>
                <span className="pricing-metric-label">Lead Time</span>
                <div style={{ fontWeight: 800, fontSize: "13px", color: "var(--color-berry)" }}>
                  {sup.leadTimeDays} {sup.leadTimeDays === 1 ? "Day" : "Days"}
                </div>
              </div>
              <div>
                <span className="pricing-metric-label">Min. Order (MOQ)</span>
                <div style={{ fontWeight: 700, fontSize: "12.5px" }}>{sup.minimumOrder}</div>
              </div>
              <div>
                <span className="pricing-metric-label">Reliability</span>
                <div style={{ fontWeight: 800, fontSize: "13px", color: "#059669" }}>
                  {sup.reliabilityScore}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "4px", fontSize: "12px", color: "var(--text-slate-600)", borderTop: "1px dashed var(--border-subtle)", paddingTop: "10px" }}>
              <div>Contact: <strong>{sup.contactPerson}</strong></div>
              <div>Email: <code>{sup.email}</code></div>
              <div>Phone: <code>{sup.phone}</code></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

