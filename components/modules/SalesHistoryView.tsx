"use client";

import React, { useState } from "react";
import { MOCK_SALES_HISTORY } from "@/data/mockData";

export const SalesHistoryView: React.FC = () => {
  const [selectedChannel, setSelectedChannel] = useState<string>("All");

  const filteredSales =
    selectedChannel === "All"
      ? MOCK_SALES_HISTORY
      : MOCK_SALES_HISTORY.filter((s) => s.channel === selectedChannel);

  const totalCups = filteredSales.reduce((acc, curr) => acc + curr.cupsSold, 0);
  const totalRev = filteredSales.reduce((acc, curr) => acc + curr.totalRevenue, 0);

  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            Historical Sales &amp; Channel Logs
          </h2>
          <span className="module-header-subtitle">
            Daily completed sales aggregated from social media channels — feeds the 7-day moving average
          </span>
        </div>

        <div className="module-header-actions">
          <select
            id="sales-channel-filter"
            name="salesChannelFilter"
            className="module-search-input"
            value={selectedChannel}
            onChange={(e) => setSelectedChannel(e.target.value)}
            style={{ width: "170px" }}
            aria-label="Filter sales by social channel"
          >
            <option value="All">All Channels</option>
            <option value="Instagram DM">Instagram DM</option>
            <option value="TikTok Shop">TikTok Shop</option>
            <option value="Facebook Messenger">Facebook Messenger</option>
            <option value="Walk-in Pickup">Walk-in Pickup</option>
          </select>
        </div>
      </div>

      <div className="module-content-body">
        {/* Summary Metric Ribbon */}
        <div className="overview-stats-grid" style={{ marginBottom: "20px" }}>
          <div className="overview-stat-tile">
            <span className="overview-stat-label">Filtered Cup Sales</span>
            <span className="overview-stat-value">{totalCups} Cups</span>
            <span className="overview-stat-sub">Across {filteredSales.length} recorded batches</span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Total Realized Revenue</span>
            <span className="overview-stat-value">₱{totalRev.toLocaleString()}</span>
            <span className="overview-stat-sub">Average Order: ₱{(totalRev / filteredSales.length).toFixed(0)}</span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Top Ordering Channel</span>
            <span className="overview-stat-value">Instagram</span>
            <span className="overview-stat-sub">48% of total dessert cup volume</span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Data Validity Status</span>
            <span className="overview-stat-value" style={{ color: "#059669" }}>Verified</span>
            <span className="overview-stat-sub">Audit completed for rolling forecast</span>
          </div>
        </div>

        {/* Sales Table */}
        <div className="forecast-table-card">
          <div className="table-wrapper">
            <table className="forecast-table" aria-label="Completed Sales History Table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Channel</th>
                  <th>Dessert Product</th>
                  <th className="col-metric">Cups Sold</th>
                  <th className="col-metric">Unit Price</th>
                  <th className="col-metric">Total Revenue</th>
                  <th>Production Batch</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.map((sale) => (
                  <tr key={sale.id}>
                    <td style={{ fontWeight: 600 }}>{sale.date}</td>
                    <td>
                      <span className="status-pill status-active">{sale.channel}</span>
                    </td>
                    <td>
                      <strong>{sale.product}</strong>
                    </td>
                    <td className="metric-cell-value">{sale.cupsSold}</td>
                    <td className="metric-cell-value">₱{sale.unitPrice}</td>
                    <td className="metric-cell-value" style={{ color: "var(--color-berry-deep)" }}>
                      ₱{sale.totalRevenue.toLocaleString()}
                    </td>
                    <td>
                      <code style={{ fontSize: "11px", color: "var(--text-slate-500)", backgroundColor: "var(--bg-canvas)", padding: "2px 6px", borderRadius: "4px" }}>
                        {sale.batchCode}
                      </code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

