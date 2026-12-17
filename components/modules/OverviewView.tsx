"use client";

import React from "react";
import type { DashboardWorkspaceData } from "@/types";

interface OverviewViewProps {
  workspace: DashboardWorkspaceData;
  onGoToForecast: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  workspace,
  onGoToForecast,
}) => {
  const dailyRate = Math.round(
    workspace.forecasts.reduce((s, r) => s + r.dailyMovingAvg, 0)
  );
  const activeOrders = workspace.orders.filter(
    (o) => !["Fulfilled", "Cancelled"].includes(o.status)
  );
  const activeCupCount = activeOrders.reduce(
    (s, o) => s + o.items.reduce((acc, i) => acc + i.quantity, 0),
    0
  );
  const shortages = workspace.materialGaps.filter((g) => g.shortageQty > 0);
  const openPos = workspace.purchaseOrders.filter((po) =>
    ["Pending Approval", "Approved", "Dispatched", "Partially Received"].includes(
      po.status
    )
  );

  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
            </svg>
            Overview
          </h2>
          <span className="module-header-subtitle">
            Quick snapshot of demand, open orders, and stock health
          </span>
        </div>

        <button type="button" className="mode-toggle-btn" onClick={onGoToForecast}>
          <span>View Demand Forecast</span>
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>

      <div className="module-content-body">
        <div className="overview-stats-grid">
          <div className="overview-stat-tile">
            <span className="overview-stat-label">Daily Moving Avg Rate</span>
            <span className="overview-stat-value">{dailyRate} Units/d</span>
            <span className="overview-stat-sub">
              {workspace.operatingDaysCount}/7 operating days ({workspace.confidenceStatus})
            </span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Active Orders Queue</span>
            <span className="overview-stat-value">{activeOrders.length} Open</span>
            <span className="overview-stat-sub">{activeCupCount} cups pending fulfillment</span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Projected Material Gaps</span>
            <span
              className="overview-stat-value"
              style={{
                color: shortages.length > 0 ? "var(--semantic-rose)" : "var(--semantic-emerald)",
              }}
            >
              {shortages.length} {shortages.length === 1 ? "Alert" : "Alerts"}
            </span>
            <span className="overview-stat-sub">
              {shortages.length > 0
                ? `${shortages[0].materialName} short ${shortages[0].shortageQty} ${shortages[0].unit}`
                : "All BOM materials covered"}
            </span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Open Purchase Orders</span>
            <span className="overview-stat-value">{openPos.length} Active</span>
            <span className="overview-stat-sub">Awaiting approval, dispatch, or receiving</span>
          </div>
        </div>

        <div className="workspace-split-container">
          <div className="forecast-table-card">
            <div className="panel-header-bar">
              <div className="panel-header-titles">
                <h3 className="panel-title">Immediate Prep &amp; Pickup Queue</h3>
                <span className="panel-subtitle">Non-terminal social &amp; portal orders</span>
              </div>
              <span className="status-pill status-active">Live Queue</span>
            </div>

            <div className="table-wrapper">
              <table className="forecast-table" aria-label="Active Order Queue">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Pickup</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {activeOrders.slice(0, 6).map((ord) => (
                    <tr key={ord.id}>
                      <td className="tabular-figure" style={{ fontWeight: 700 }}>{ord.orderCode}</td>
                      <td>
                        <strong>{ord.customerName}</strong>
                        <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>{ord.channel}</div>
                      </td>
                      <td>{ord.items.map((i) => `${i.quantity}x ${i.productName}`).join(", ")}</td>
                      <td>{ord.scheduledPickup ?? "-"}</td>
                      <td>
                        <span
                          className={`status-pill ${
                            ord.status === "Ready for Pickup"
                              ? "status-instock"
                              : ord.status === "Pending Stock"
                              ? "status-critical"
                              : "status-reorder"
                          }`}
                        >
                          {ord.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {activeOrders.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: "center", color: "var(--ink-muted)" }}>
                        No pending customer orders.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="forecast-review-card">
            <div className="panel-header-bar">
              <div className="panel-header-titles">
                <h3 className="panel-title">Ingredient Readiness Radar</h3>
                <span className="panel-subtitle">On-Hand &minus; Reserved vs Reorder Points</span>
              </div>
            </div>

            <div className="review-card-body">
              {[...workspace.materials]
                .sort((a, b) => {
                  const rank = { Critical: 0, "Reorder Soon": 1, "In Stock": 2 };
                  return (
                    rank[a.status] - rank[b.status] ||
                    a.availableQty / Math.max(1, a.maxCapacity) -
                      b.availableQty / Math.max(1, b.maxCapacity)
                  );
                })
                .slice(0, 5)
                .map((item) => {
                const percent = Math.min(
                  100,
                  Math.round((item.availableQty / Math.max(1, item.maxCapacity)) * 100)
                );
                const isCrit = item.status === "Critical";
                const isWarn = item.status === "Reorder Soon";
                return (
                  <div key={item.id} className="review-param-item">
                    <div className="param-label-row">
                      <span style={{ fontWeight: 600, fontSize: "12.5px" }}>{item.name}</span>
                      <span
                        className={`status-pill ${
                          isCrit ? "status-critical" : isWarn ? "status-reorder" : "status-instock"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="stock-meter-wrap">
                      <div className="stock-meter-track">
                        <div
                          className={`stock-meter-fill ${
                            isCrit ? "fill-red" : isWarn ? "fill-amber" : "fill-green"
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <div className="stock-meter-labels tabular-figure">
                        <span>
                          Avail: {item.availableQty} {item.unit} (Res: {item.reservedQty})
                        </span>
                        <span>Reorder: {item.reorderPoint} {item.unit}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
