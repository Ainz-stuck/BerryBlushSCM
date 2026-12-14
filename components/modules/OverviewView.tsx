"use client";

import React from "react";
import {
  MOCK_INVENTORY_ITEMS,
  MOCK_CUSTOMER_ORDERS,
} from "@/data/mockData";

interface OverviewViewProps {
  onGoToForecast: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ onGoToForecast }) => {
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
            Operations Overview Dashboard
          </h2>
          <span className="module-header-subtitle">
            Executive Summary: Daily Production, Order Queues &amp; Stockout Risk Monitoring
          </span>
        </div>

        <button type="button" className="mode-toggle-btn" onClick={onGoToForecast}>
          <span>View Primary Demand Forecast</span>
          <span className="mode-toggle-pill">&rarr;</span>
        </button>
      </div>

      <div className="module-content-body">
        {/* Top 4 Stats Tiles */}
        <div className="overview-stats-grid">
          <div className="overview-stat-tile">
            <span className="overview-stat-label">Today&apos;s Projected Demand</span>
            <span className="overview-stat-value">74 Cups</span>
            <span className="overview-stat-sub">Based on 7-Day Rolling Moving Avg</span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Active Social Orders</span>
            <span className="overview-stat-value">4 Pending</span>
            <span className="overview-stat-sub">20 Total Cups in Prep Queue</span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Critical Stockout Alert</span>
            <span className="overview-stat-value" style={{ color: "var(--semantic-rose)" }}>180 Cups</span>
            <span className="overview-stat-sub">12oz Transparent Cups below reorder pt</span>
          </div>

          <div className="overview-stat-tile">
            <span className="overview-stat-label">Chilled Cream Buffer</span>
            <span className="overview-stat-value">9.4 kg</span>
            <span className="overview-stat-sub">Sufficient for 2.2 days production</span>
          </div>
        </div>

        {/* 2-Column Overview Split */}
        <div className="workspace-split-container">
          {/* Left: Active Today's Orders Queue */}
          <div className="forecast-table-card">
            <div className="panel-header-bar">
              <div className="panel-header-titles">
                <h3 className="panel-title">Immediate Prep &amp; Pickup Queue</h3>
                <span className="panel-subtitle">Orders encoded from Instagram, TikTok &amp; Messenger</span>
              </div>
              <span className="status-pill status-active">Live Orders</span>
            </div>

            <div className="table-wrapper">
              <table className="forecast-table" aria-label="Immediate Prep and Pickup Queue Table">
                <thead>
                  <tr>
                    <th>Order Code</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Pickup Window</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {MOCK_CUSTOMER_ORDERS.map((ord) => (
                    <tr key={ord.id}>
                      <td style={{ fontWeight: 700, fontFamily: "var(--font-mono)" }}>{ord.orderCode}</td>
                      <td>
                        <strong>{ord.customerName}</strong>
                        <div style={{ fontSize: "11px", color: "var(--text-slate-400)" }}>{ord.channel}</div>
                      </td>
                      <td>{ord.itemsOrdered}</td>
                      <td>{ord.scheduledPickup}</td>
                      <td>
                        <span
                          className={`status-pill ${
                            ord.status === "Ready for Pickup"
                              ? "status-instock"
                              : ord.status === "In Preparation"
                              ? "status-preferred"
                              : "status-reorder"
                          }`}
                        >
                          {ord.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Ingredient Readiness Radar */}
          <div className="forecast-review-card">
            <div className="panel-header-bar">
              <div className="panel-header-titles">
                <h3 className="panel-title">Ingredient Readiness Radar</h3>
                <span className="panel-subtitle">Inventory levels vs 7-day predicted recipe burn</span>
              </div>
            </div>

            <div className="review-card-body">
              {MOCK_INVENTORY_ITEMS.slice(0, 4).map((item) => {
                const percent = Math.min(100, Math.round((item.currentStock / item.maxCapacity) * 100));
                const isCrit = item.status === "Critical";
                const isWarn = item.status === "Reorder Soon";
                return (
                  <div key={item.id} className="review-param-item">
                    <div className="param-label-row">
                      <span style={{ fontWeight: 700, fontSize: "12px", color: "var(--text-slate-800)" }}>
                        {item.name}
                      </span>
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
                      <div className="stock-meter-labels">
                        <span>Current: {item.currentStock} {item.unit}</span>
                        <span>Reorder point: {item.reorderPoint} {item.unit}</span>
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

