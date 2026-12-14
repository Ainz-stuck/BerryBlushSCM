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
  onToggleMode: () => void;
}

export const ForecastTable: React.FC<ForecastTableProps> = ({
  isSampleDataMode,
  onToggleMode,
}) => {
  const sampleRowsWithTags = SAMPLE_FORECAST_ROWS.map((r, i) => ({
    ...r,
    categoryTag:
      i === 0
        ? "Layered Graham & Cream"
        : i === 1
        ? "Creamy Filling Variant"
        : i === 2
        ? "Layered Graham Snack"
        : "Strawberry Bundle Variant",
  }));

  const rows = isSampleDataMode ? sampleRowsWithTags : WIREFRAME_FORECAST_ROWS;

  return (
    <section className="forecast-table-card" aria-label="Product Demand Forecast Table">
      <div className="panel-header-bar">
        <div className="panel-header-titles">
          <h3 className="panel-title">Product Demand Forecast</h3>
          <span className="panel-subtitle">
            Derived from valid completed orders grouped by product and date (cancellations excluded)
          </span>
        </div>

        <button
          type="button"
          className="mode-toggle-btn"
          onClick={onToggleMode}
          title="Toggle between sample operating numbers and wireframe '--' placeholders"
          aria-label="Toggle between sample operating numbers and wireframe mode"
        >
          <span className="mode-toggle-label">
            {isSampleDataMode ? "Preview: Sample Data" : "Mode: Wireframe (--)"}
          </span>
          <span className="mode-toggle-pill" aria-hidden="true">&#x21c4;</span>
        </button>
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
                      <span className="product-label-badge">[Dessert Product]</span>
                      <span className="product-category-tag">{row.categoryTag}</span>
                      <strong className="product-title-text">{row.productName}</strong>
                    </div>
                    <div className="product-specs-sub">
                      <span className="product-cup-size">{row.variant}</span> &bull;{" "}
                      <span className="product-recipe-summary">{row.recipeSpecs}</span>
                    </div>
                  </div>
                </td>
                <td className="metric-cell-value tabular-figure">{row.last7DaysSales}</td>
                <td
                  className="metric-cell-value tabular-figure"
                  style={{
                    color: isSampleDataMode ? "var(--color-berry-deep)" : "inherit",
                    fontWeight: isSampleDataMode ? 700 : 500,
                  }}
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
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <span className="footnote-formula-text">
            <strong>7-day moving-average demand</strong> = Total completed cups sold in last 7 days &divide; 7
          </span>
        </div>
        <span className="footnote-data-status">
          {isSampleDataMode ? "Live Model Demo (520 Units Forecasted)" : "Awaiting Social-Media Order Feeds"}
        </span>
      </div>
    </section>
  );
};
