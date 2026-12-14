"use client";

import React from "react";
import { MOCK_RECIPES } from "@/data/mockData";

export const RecipesView: React.FC = () => {
  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
              <path d="M6 6h10" />
              <path d="M6 10h10" />
              <path d="M6 14h6" />
            </svg>
            Materials &amp; Recipes (Bill of Materials)
          </h2>
          <span className="module-header-subtitle">
            Standard unit conversions translating forecasted dessert cups into exact ingredient requirements
          </span>
        </div>
      </div>

      <div className="recipes-grid">
        {MOCK_RECIPES.map((recipe) => (
          <div key={recipe.id} className="recipe-bom-card">
            <div className="recipe-card-top">
              <div>
                <h3 className="recipe-title-h3">{recipe.productName}</h3>
                <span style={{ fontSize: "11.5px", color: "var(--color-berry)", fontWeight: 600 }}>
                  {recipe.cupSize} &bull; Yield: {recipe.yieldPerBatch}
                </span>
              </div>
              <span className="status-pill status-instock">{recipe.margin} Margin</span>
            </div>

            <div className="recipe-pricing-strip">
              <div>
                <span className="pricing-metric-label">Retail Price</span>
                <div className="pricing-metric-val">{recipe.retailPrice}</div>
              </div>
              <div>
                <span className="pricing-metric-label">Estimated Cost</span>
                <div className="pricing-metric-val" style={{ color: "var(--text-slate-800)" }}>
                  {recipe.estimatedCost}
                </div>
              </div>
              <div>
                <span className="pricing-metric-label">Gross Margin</span>
                <div className="pricing-metric-val" style={{ color: "#059669" }}>
                  {recipe.margin}
                </div>
              </div>
            </div>

            <div className="table-wrapper">
              <table className="forecast-table" style={{ fontSize: "12px" }} aria-label={`Bill of materials for ${recipe.productName}`}>
                <thead>
                  <tr>
                    <th>BOM Ingredient</th>
                    <th>Portion</th>
                    <th className="col-metric">Cost/Unit</th>
                    <th className="col-metric">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {recipe.materials.map((mat, i) => (
                    <tr key={i}>
                      <td>
                        <strong>{mat.ingredient}</strong>
                      </td>
                      <td>{mat.quantity}</td>
                      <td className="metric-cell-value">{mat.unitCost}</td>
                      <td className="metric-cell-value" style={{ color: "var(--color-berry-deep)" }}>
                        {mat.subtotal}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

