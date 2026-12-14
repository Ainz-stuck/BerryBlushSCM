"use client";

import React from "react";
import type { DemandForecastRow } from "@/types";

interface ForecastTableProps {
  forecasts: DemandForecastRow[];
  isSampleDataMode: boolean;
}

export const ForecastTable: React.FC<ForecastTableProps> = ({
  forecasts,
  isSampleDataMode,
}) => {
  const totalNext7d = forecasts.reduce(
    (sum, r) => sum + (r.adjusted7dUnits || r.next7dPredictedUnits),
    0
  );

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
            {isSampleDataMode ? `${totalNext7d} Units Horizon` : "Schema View"}
          </span>
        </div>

        <div className="table-wrapper">
          <table className="forecast-table" aria-label="Product Demand Forecast Table">
            <thead>
              <tr>
                <th scope="col" style={{ width: "58%" }}>Product</th>
                <th scope="col" className="col-metric" style={{ width: "21%" }}>Last 7 Days</th>
                <th scope="col" className="col-metric" style={{ width: "21%" }}>Next 7 Days</th>
              </tr>
            </thead>
            <tbody>
              {forecasts.map((row) => {
                const nextUnits = row.adjusted7dUnits || row.next7dPredictedUnits;
                const hasPromo = row.promoId !== null && row.adjusted7dUnits !== row.next7dPredictedUnits;
                return (
                  <tr key={row.productId} className="forecast-table-row">
                    <td>
                      <div className="product-cell">
                        <div className="product-name-row">
                          <strong className="product-title-text">{row.productName}</strong>
                          <span className="editorial-tag-pill">{row.categoryTag}</span>
                        </div>
                        <div className="product-specs-sub">{row.recipeSummary}</div>
                      </div>
                    </td>
                    <td className="metric-cell-value tabular-figure">
                      {isSampleDataMode ? `${row.last7dUnits} units` : "--"}
                    </td>
                    <td
                      className={`metric-cell-value tabular-figure ${isSampleDataMode ? "is-forecast-highlight" : ""}`}
                    >
                      {isSampleDataMode
                        ? `${nextUnits} units${hasPromo ? "*" : ""}`
                        : "--"}
                    </td>
                  </tr>
                );
              })}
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
            {isSampleDataMode
              ? "Live PostgreSQL Query (* promo override active)"
              : "Wireframe Schema Preview"}
          </span>
        </div>
      </div>
    </section>
  );
};
