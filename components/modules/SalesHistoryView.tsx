"use client";

import React, { useState } from "react";
import type { DashboardWorkspaceData } from "@/types";
import { SalesAnalyticsCharts } from "@/components/charts/SalesAnalyticsCharts";

interface SalesHistoryViewProps {
  workspace: DashboardWorkspaceData;
}

export const SalesHistoryView: React.FC<SalesHistoryViewProps> = ({
  workspace,
}) => {
  const [selectedChannel, setSelectedChannel] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const validCompleted = workspace.orders.filter((o) => o.status === "Fulfilled");

  const q = searchQuery.trim().toLowerCase();
  const filteredSales = validCompleted.filter((s) => {
    if (selectedChannel !== "All" && s.channel !== selectedChannel) return false;
    if (!q) return true;
    return (
      s.orderCode.toLowerCase().includes(q) ||
      s.customerName.toLowerCase().includes(q) ||
      s.items.some((i) => i.productName.toLowerCase().includes(q))
    );
  });

  const totalUnits = filteredSales.reduce(
    (acc, o) => acc + o.items.reduce((sum, i) => sum + i.quantity, 0),
    0
  );
  const totalRev = filteredSales.reduce((acc, o) => acc + o.totalAmount, 0);

  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9.5" />
              <polyline points="12 7 12 12 15.5 14" />
            </svg>
            Completed Sales History
          </h2>
          <span className="module-header-subtitle">
            Valid fulfilled orders from PostgreSQL (cancelled requests excluded from 7-day average)
            {workspace.orders.length >= 200 ? " · Showing latest 200 orders" : ""}
          </span>
        </div>

        <div className="module-header-actions" style={{ flexWrap: "wrap" }}>
          <input
            type="search"
            className="module-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order, customer, product..."
            aria-label="Search completed sales"
            style={{ width: "200px" }}
          />
          <select
            id="sales-channel-filter"
            name="salesChannelFilter"
            className="module-search-input"
            value={selectedChannel}
            onChange={(e) => setSelectedChannel(e.target.value)}
            style={{ width: "180px" }}
            aria-label="Filter sales by social channel"
          >
            <option value="All">All Channels</option>
            <option value="Instagram">Instagram</option>
            <option value="TikTok">TikTok</option>
            <option value="Facebook">Facebook</option>
            <option value="Direct Phone">Direct Phone</option>
            <option value="Customer Portal">Customer Portal</option>
          </select>
        </div>
      </div>

      <div className="module-content-body">
        <div className="overview-stats-grid">
          <div className="overview-stat-tile">
            <span className="overview-stat-label">Completed Units</span>
            <span className="overview-stat-value">{totalUnits}</span>
            <span className="overview-stat-sub">Across {filteredSales.length} completed orders</span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Realized Revenue</span>
            <span className="overview-stat-value">&#8369;{totalRev.toLocaleString()}</span>
            <span className="overview-stat-sub">
              Avg Order: &#8369;
              {filteredSales.length > 0 ? Math.round(totalRev / filteredSales.length) : 0}
            </span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Valid Operating Window</span>
            <span className="overview-stat-value">{workspace.operatingDaysCount} / 7 Days</span>
            <span className="overview-stat-sub">{workspace.confidenceStatus}</span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Cancelled Excluded</span>
            <span className="overview-stat-value">
              {workspace.orders.filter((o) => o.status === "Cancelled").length} Orders
            </span>
            <span className="overview-stat-sub">Never counted toward forecast averages</span>
          </div>
        </div>

        <SalesAnalyticsCharts
          validCompleted={validCompleted}
          filteredSales={filteredSales}
          totalUnits={totalUnits}
          totalRev={totalRev}
        />

        <div className="forecast-table-card">
          <div className="table-wrapper">
            <table className="forecast-table" aria-label="Completed Sales History Table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Order Code</th>
                  <th>Channel</th>
                  <th>Items Sold</th>
                  <th className="col-metric">Units</th>
                  <th className="col-metric">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.map((sale) => {
                  const units = sale.items.reduce((s, i) => s + i.quantity, 0);
                  return (
                    <tr key={sale.id}>
                      <td>{new Date(sale.fulfilledAt ?? sale.createdAt).toLocaleDateString()}</td>
                      <td className="tabular-figure" style={{ fontWeight: 700 }}>{sale.orderCode}</td>
                      <td><span className="editorial-tag-pill">{sale.channel}</span></td>
                      <td>{sale.items.map((i) => `${i.quantity}x ${i.productName}`).join(", ")}</td>
                      <td className="metric-cell-value">{units}</td>
                      <td className="metric-cell-value" style={{ color: "var(--color-berry-deep)" }}>
                        &#8369;{sale.totalAmount.toLocaleString()}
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
