"use client";

import React, { useState } from "react";
import { MOCK_INVENTORY_ITEMS } from "@/data/mockData";

export const InventoryView: React.FC = () => {
  const [filterCategory, setFilterCategory] = useState<string>("All");

  const filteredItems =
    filterCategory === "All"
      ? MOCK_INVENTORY_ITEMS
      : MOCK_INVENTORY_ITEMS.filter((i) => i.category === filterCategory);

  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <path d="m7.5 4.27 9 5.15" />
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
              <path d="m3.3 7 8.7 5 8.7-5" />
              <path d="M12 22V12" />
            </svg>
            Inventory &amp; Stock Levels
          </h2>
          <span className="module-header-subtitle">
            Real-time tracking of dessert cups, raw ingredients, and transparent packaging with shelf-life alerts
          </span>
        </div>

        <div className="module-header-actions">
          <select
            id="inventory-category-filter"
            name="inventoryCategoryFilter"
            className="module-search-input"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            style={{ width: "160px" }}
            aria-label="Filter inventory by product category"
          >
            <option value="All">All Categories</option>
            <option value="Ingredients">Ingredients</option>
            <option value="Packaging">Packaging</option>
            <option value="Finished Goods">Finished Goods</option>
          </select>
        </div>
      </div>

      <div className="module-content-body">
        <div className="forecast-table-card">
          <div className="table-wrapper">
            <table className="forecast-table" aria-label="Inventory Stock Levels and Perishability Table">
              <thead>
                <tr>
                  <th>SKU &amp; Batch</th>
                  <th>Item Name</th>
                  <th>Category</th>
                  <th style={{ minWidth: "160px" }}>Stock Level &amp; Capacity</th>
                  <th>Reorder Point</th>
                  <th>Shelf Life &amp; Storage</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const percent = Math.min(100, Math.round((item.currentStock / item.maxCapacity) * 100));
                  const isCrit = item.status === "Critical";
                  const isWarn = item.status === "Reorder Soon";

                  return (
                    <tr key={item.id}>
                      <td>
                        <div style={{ fontWeight: 700, fontFamily: "var(--font-mono)", fontSize: "12px" }}>
                          {item.sku}
                        </div>
                        <div style={{ fontSize: "10.5px", color: "var(--text-slate-400)" }}>
                          {item.batchNumber}
                        </div>
                      </td>
                      <td>
                        <strong>{item.name}</strong>
                      </td>
                      <td>
                        <span className="status-pill status-active">{item.category}</span>
                      </td>
                      <td>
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
                            <strong style={{ color: "var(--text-slate-900)" }}>
                              {item.currentStock} {item.unit}
                            </strong>
                            <span>Max: {item.maxCapacity} {item.unit}</span>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>
                        {item.reorderPoint} {item.unit}
                      </td>
                      <td>
                        <span style={{ fontSize: "12px", color: isCrit || isWarn ? "var(--color-berry-deep)" : "var(--text-slate-600)" }}>
                          {item.shelfLife}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`status-pill ${
                            isCrit ? "status-critical" : isWarn ? "status-reorder" : "status-instock"
                          }`}
                        >
                          {item.status}
                        </span>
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

