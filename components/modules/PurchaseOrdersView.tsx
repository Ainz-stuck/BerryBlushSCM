"use client";

import React from "react";
import { MOCK_PURCHASE_ORDERS } from "@/data/mockData";

export const PurchaseOrdersView: React.FC = () => {
  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            Purchase Orders &amp; Inbound Replenishment
          </h2>
          <span className="module-header-subtitle">
            Replenishment orders dispatched to vendors based on calculated ingredient gap shortages
          </span>
        </div>
      </div>

      <div className="module-content-body">
        <div className="forecast-table-card">
          <div className="table-wrapper">
            <table className="forecast-table" aria-label="Purchase Orders and Inbound Shipments Table">
              <thead>
                <tr>
                  <th>PO Number</th>
                  <th>Vendor</th>
                  <th>Items Summary</th>
                  <th>Order Date</th>
                  <th>Expected Delivery</th>
                  <th className="col-metric">Total Cost</th>
                  <th>Authorized By</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {MOCK_PURCHASE_ORDERS.map((po) => {
                  let statusClass = "status-instock";
                  if (po.status === "Pending Approval") statusClass = "status-reorder";
                  if (po.status === "In Transit") statusClass = "status-preferred";

                  return (
                    <tr key={po.id}>
                      <td style={{ fontWeight: 800, fontFamily: "var(--font-mono)" }}>
                        {po.poNumber}
                      </td>
                      <td>
                        <strong>{po.vendor}</strong>
                      </td>
                      <td>{po.itemsSummary}</td>
                      <td>{po.orderDate}</td>
                      <td style={{ fontWeight: 600, color: "var(--color-berry-deep)" }}>
                        {po.expectedDelivery}
                      </td>
                      <td className="metric-cell-value">{po.totalCost}</td>
                      <td>
                        <span style={{ fontSize: "11.5px", color: "var(--text-slate-600)" }}>
                          {po.authorizedBy}
                        </span>
                      </td>
                      <td>
                        <span className={`status-pill ${statusClass}`}>{po.status}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

