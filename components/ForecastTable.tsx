"use client";

import React from "react";
import type { DemandForecastRow } from "@/types";
import { DemandForecastBarChart } from "@/components/charts/DemandForecastBarChart";

interface ForecastTableProps {
  forecasts: DemandForecastRow[];
}

export const ForecastTable: React.FC<ForecastTableProps> = ({ forecasts }) => {
  const totalNext7d = forecasts.reduce(
    (sum, r) => sum + (r.adjusted7dUnits || r.next7dPredictedUnits),
    0
  );

  return (
    <section className="bezel-core forecast-table-core" aria-label="Product Demand Forecast Table">
      <div className="panel-header-bar">
        <div className="panel-header-titles">
          <h2 className="panel-title">Product Demand Forecast</h2>
          <span className="panel-subtitle">
            Completed orders grouped by product (cancellations excluded)
          </span>
        </div>
        <span className="editorial-tag-pill">
          {totalNext7d} Units Next 7d
        </span>
      </div>

        <DemandForecastBarChart forecasts={forecasts} />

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
                      {row.last7dUnits} units
                    </td>
                    <td className="metric-cell-value tabular-figure is-forecast-highlight">
                      {`${nextUnits} units${hasPromo ? "*" : ""}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
    </section>
  );
};
