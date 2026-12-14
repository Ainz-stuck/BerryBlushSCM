"use client";

import React from "react";
import type { DashboardWorkspaceData } from "@/types";

interface ReportsViewProps {
  workspace: DashboardWorkspaceData;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ workspace }) => {
  const rankedProducts = [...workspace.forecasts].sort(
    (a, b) => b.last7dUnits - a.last7dUnits
  );
  const avgProductSales =
    rankedProducts.length > 0
      ? rankedProducts.reduce((sum, p) => sum + p.last7dUnits, 0) / rankedProducts.length
      : 0;
  const slowMaterials = workspace.materials.filter((m) => m.isSlowMoving);
  const spoilageLogs = workspace.stockMovements.filter(
    (sm) => sm.movementType === "SPOILAGE"
  );
  const spoilageUnits = spoilageLogs.reduce(
    (sum, s) => sum + Math.abs(s.qtyDelta),
    0
  );
  const stockoutOrders = workspace.orders.filter(
    (o) => o.status === "Pending Stock"
  ).length;
  const totalOrders = Math.max(1, workspace.orders.length);
  const stockoutPct = ((stockoutOrders / totalOrders) * 100).toFixed(1);

  const completedPos = workspace.purchaseOrders.filter(
    (p) => p.status === "Completed"
  ).length;
  const poCompletionPct =
    workspace.purchaseOrders.length > 0
      ? ((completedPos / workspace.purchaseOrders.length) * 100).toFixed(0)
      : "0";

  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
            Live Supply Chain Reports &amp; Audit Analytics
          </h2>
          <span className="module-header-subtitle">
            All metrics computed live from PostgreSQL orders, material gaps, and stock movements
          </span>
        </div>
      </div>

      <div className="module-content-body module-list-stack">
        <div className="overview-stats-grid" style={{ marginBottom: 0 }}>
          <div className="overview-stat-tile">
            <span className="overview-stat-label">Forecast History Window</span>
            <span className="overview-stat-value">{workspace.operatingDaysCount} / 7 Days</span>
            <span className="overview-stat-sub">{workspace.confidenceStatus}</span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Order Stockout Rate</span>
            <span className="overview-stat-value">{stockoutPct}%</span>
            <span className="overview-stat-sub">{stockoutOrders} Pending Stock / {workspace.orders.length} orders</span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Logged Spoilage Events</span>
            <span className="overview-stat-value">{spoilageLogs.length} Logs</span>
            <span className="overview-stat-sub">{spoilageUnits.toFixed(2)} units written off in audit</span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">PO Fulfilled Rate</span>
            <span className="overview-stat-value">{poCompletionPct}%</span>
            <span className="overview-stat-sub">{completedPos} of {workspace.purchaseOrders.length} POs completed</span>
          </div>
        </div>

        {/* Fast vs Slow Movers Table */}
        <div className="forecast-table-card">
          <div className="panel-header-bar">
            <div className="panel-header-titles">
              <h3 className="panel-title" style={{ fontSize: "18px" }}>Fast vs. Slow Moving Products (Last 7 Days)</h3>
              <span className="panel-subtitle">Ranked by live completed unit velocity</span>
            </div>
            <span className="editorial-tag-pill">{slowMaterials.length} Slow-Moving Materials Flagged</span>
          </div>
          <div className="table-wrapper">
            <table className="forecast-table" aria-label="Product Velocity Report">
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="col-metric">Last 7d Sales</th>
                  <th className="col-metric">Daily Avg</th>
                  <th className="col-metric">7d Forecast</th>
                  <th>Velocity Tier</th>
                </tr>
              </thead>
              <tbody>
                {rankedProducts.map((p) => {
                  const isFast = p.last7dUnits > 0 && p.last7dUnits >= avgProductSales;
                  const tierLabel =
                    p.last7dUnits === 0
                      ? "No Sales"
                      : isFast
                      ? "Fast Mover"
                      : "Moderate / Slow";
                  return (
                  <tr key={p.productId}>
                    <td><strong>{p.productName}</strong></td>
                    <td className="metric-cell-value tabular-figure">{p.last7dUnits}</td>
                    <td className="metric-cell-value tabular-figure">{p.dailyMovingAvg.toFixed(1)}</td>
                    <td className="metric-cell-value tabular-figure">{p.adjusted7dUnits || p.next7dPredictedUnits}</td>
                    <td>
                      <span className={`status-pill ${isFast ? "status-instock" : "status-neutral"}`}>
                        {tierLabel}
                      </span>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Projected Supply Gap Summary */}
        <div className="forecast-table-card">
          <div className="panel-header-bar">
            <div className="panel-header-titles">
              <h3 className="panel-title" style={{ fontSize: "18px" }}>7-Day Material Supply Gap Report</h3>
              <span className="panel-subtitle">Required &minus; (On-Hand &minus; Reserved + Incoming POs)</span>
            </div>
          </div>
          <div className="table-wrapper">
            <table className="forecast-table" aria-label="Material Supply Gap Report">
              <thead>
                <tr>
                  <th>Material</th>
                  <th className="col-metric">Required</th>
                  <th className="col-metric">On-Hand</th>
                  <th className="col-metric">Incoming PO</th>
                  <th className="col-metric">Proj Available</th>
                  <th className="col-metric">Net Gap</th>
                </tr>
              </thead>
              <tbody>
                {workspace.materialGaps.map((g) => (
                  <tr key={g.materialId}>
                    <td><strong>{g.materialName}</strong></td>
                    <td className="metric-cell-value tabular-figure">{g.requiredQty} {g.unit}</td>
                    <td className="metric-cell-value tabular-figure">{g.onHandQty} {g.unit}</td>
                    <td className="metric-cell-value tabular-figure">{g.incomingPoQty} {g.unit}</td>
                    <td className="metric-cell-value tabular-figure">{g.projectedAvailableQty} {g.unit}</td>
                    <td className="metric-cell-value tabular-figure" style={{ color: g.shortageQty > 0 ? "var(--semantic-rose)" : "var(--semantic-emerald)" }}>
                      {g.shortageQty > 0 ? `-${g.shortageQty} ${g.unit}` : "Covered"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Forecast Accuracy: Predicted vs. Actual Finished 7-Day Periods */}
        <div className="forecast-table-card">
          <div className="panel-header-bar">
            <div className="panel-header-titles">
              <h3 className="panel-title" style={{ fontSize: "18px" }}>
                Forecast Accuracy (Predicted vs. Actual Finished Periods)
              </h3>
              <span className="panel-subtitle">
                Compares past 7-day forecast snapshots against actual fulfilled orders once each 7-day window completes
              </span>
            </div>
            <span className={`status-pill ${workspace.forecastAccuracy.length > 0 ? "status-instock" : "status-reorder"}`}>
              {workspace.forecastAccuracy.length > 0
                ? `${workspace.forecastAccuracy.length} Finished Records`
                : "Insufficient History"}
            </span>
          </div>
          <div className="table-wrapper">
            <table className="forecast-table" aria-label="Forecast Accuracy Report">
              <thead>
                <tr>
                  <th>7-Day Horizon</th>
                  <th>Product</th>
                  <th className="col-metric">Predicted</th>
                  <th className="col-metric">Actual Fulfilled</th>
                  <th className="col-metric">Variance</th>
                  <th className="col-metric">Accuracy</th>
                </tr>
              </thead>
              <tbody>
                {workspace.forecastAccuracy.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", color: "var(--ink-muted)", padding: "18px" }}>
                      Insufficient finished forecast periods yet &mdash; accuracy populates automatically once a recorded 7-day forecast window completes.
                    </td>
                  </tr>
                ) : (
                  workspace.forecastAccuracy.map((row) => (
                    <tr key={`${row.forecastDate}-${row.productId}`}>
                      <td className="tabular-figure">{row.forecastDate} &ndash; {row.periodEndDate}</td>
                      <td><strong>{row.productName}</strong></td>
                      <td className="metric-cell-value tabular-figure">{row.predictedUnits}</td>
                      <td className="metric-cell-value tabular-figure">{row.actualUnits}</td>
                      <td className="metric-cell-value tabular-figure">
                        {row.varianceUnits > 0 ? `+${row.varianceUnits}` : row.varianceUnits}
                      </td>
                      <td className="metric-cell-value tabular-figure">
                        {row.accuracyPct === null ? "--" : `${row.accuracyPct}%`}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
