"use client";

import React from "react";
import { ProductForecastRow } from "@/types";
import { SAMPLE_FORECAST_ROWS } from "@/data/mockData";

export const WIREFRAME_FORECAST_ROWS: (ProductForecastRow & { categoryTag: string })[] = [
  {
    id: "prod-1",
    productName: "Classic Strawberry Graham Cup",
    variant: "12oz Transparent Cup",
    cupSize: "12oz",
    last7DaysSales: "--",
    next7DaysForecast: "--",
    statusNote: "Top Seller • High Spoilage Sensitivity",
    recipeSpecs: "Crushed Graham Cracker (40g), Creamy Blend (90g), Strawberry Compote (30g)",
    categoryTag: "Layered Graham & Cream",
  },
  {
    id: "prod-2",
    productName: "Double Cream Blush Deluxe",
    variant: "16oz Transparent Cup",
    cupSize: "16oz",
    last7DaysSales: "--",
    next7DaysForecast: "--",
    statusNote: "Premium Cup • Heavy Cream Demand",
    recipeSpecs: "Crushed Graham Cracker (55g), Creamy Blend (130g), Strawberry Slices (45g)",
    categoryTag: "Creamy Filling Variant",
  },
  {
    id: "prod-3",
    productName: "Graham Crunch Mini Cup",
    variant: "8oz Transparent Cup",
    cupSize: "8oz",
    last7DaysSales: "--",
    next7DaysForecast: "--",
    statusNote: "School Events & Snack Favorite",
    recipeSpecs: "Crushed Graham Cracker (30g), Creamy Blend (60g), Strawberry Sauce (20g)",
    categoryTag: "Layered Graham Snack",
  },
  {
    id: "prod-4",
    productName: "Berry Blush Celebration Pack",
    variant: "6-Cup Bundle Multi-pack",
    cupSize: "Bundle (6x 12oz)",
    last7DaysSales: "--",
    next7DaysForecast: "--",
    statusNote: "Weekend Social Media Pre-orders",
    recipeSpecs: "6x Standard 12oz Dessert Cups + Carrier Packaging & Spoon Sets",
    categoryTag: "Strawberry Bundle Variant",
  },
];

interface ForecastTableProps {
  isSampleDataMode: boolean;
}

export const ForecastTable: React.FC<ForecastTableProps> = ({
  isSampleDataMode,
}) => {
  const sampleRowsWithTags = SAMPLE_FORECAST_ROWS.map((r, i) => ({
    ...r,
    categoryTag:
      i === 0
        ? "12oz Classic"
        : i === 1
        ? "16oz Deluxe"
        : i === 2
        ? "8oz Mini"
        : "6-Cup Bundle",
  }));

  const wireframeWithTags = WIREFRAME_FORECAST_ROWS.map((r, i) => ({
    ...r,
    categoryTag:
      i === 0
        ? "12oz Classic"
        : i === 1
        ? "16oz Deluxe"
        : i === 2
        ? "8oz Mini"
        : "6-Cup Bundle",
  }));

  const rows = isSampleDataMode ? sampleRowsWithTags : wireframeWithTags;

  return (
    <section className="bezel-shell" aria-label="Product Demand Forecast Table">
      <div className="bezel-core forecast-table-core">
        <div className="panel-header-bar">
          <div className="panel-header-titles">
            <h2 className="panel-title">Product Demand Forecast</h2>
            <span className="panel-subtitle">
              Derived from valid completed orders grouped by product and date (cancellations excluded)
            </span>
          </div>
          <span className="editorial-tag-pill">
            {isSampleDataMode ? "520+ Cup Horizon" : "Schema View"}
          </span>
        </div>

        <div className="table-wrapper">
          <table className="forecast-table" aria-label="Product Demand Forecast Table">
            <thead>
              <tr>
                <th scope="col" style={{ width: "60%" }}>Product</th>
                <th scope="col" className="col-metric" style={{ width: "20%" }}>Last 7 Days</th>
                <th scope="col" className="col-metric" style={{ width: "20%" }}>Next 7 Days</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="forecast-table-row">
                  <td>
                    <div className="product-cell">
                      <div className="product-name-row">
                        <strong className="product-title-text">{row.productName}</strong>
                        <span className="editorial-tag-pill">{row.categoryTag}</span>
                      </div>
                      <div className="product-specs-sub">
                        {row.recipeSpecs}
                      </div>
                    </div>
                  </td>
                  <td className="metric-cell-value tabular-figure">{row.last7DaysSales}</td>
                  <td
                    className={`metric-cell-value tabular-figure ${isSampleDataMode ? "is-forecast-highlight" : ""}`}
                  >
                    {row.next7DaysForecast}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="table-formula-footnote">
          <div className="table-status-indicator">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
              <circle cx="12" cy="12" r="9.5" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <circle cx="12" cy="8.2" r="0.6" fill="currentColor" />
            </svg>
            <span className="footnote-formula-text">
              <strong>7-day moving-average demand</strong> = Total completed cups sold in last 7 days &divide; 7
            </span>
          </div>
          <span className="footnote-data-status">
            {isSampleDataMode ? "Rolling Baseline Verified" : "Awaiting Social Order Logs"}
          </span>
        </div>
      </div>
    </section>
  );
};
