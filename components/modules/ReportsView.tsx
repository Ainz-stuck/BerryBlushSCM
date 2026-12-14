"use client";

import React from "react";
import { MOCK_REPORT_METRICS } from "@/data/mockData";

export const ReportsView: React.FC = () => {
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
            Supply Chain Reports &amp; Model Accuracy
          </h2>
          <span className="module-header-subtitle">
            Quantitative performance indicators: forecast error (MAPE), stockout rate, and perishable spoilage
          </span>
        </div>
      </div>

      <div className="module-content-body module-list-stack">
        {MOCK_REPORT_METRICS.map((rep) => (
          <div key={rep.id} className="module-item-card">
            <div className="module-item-info">
              <div className="module-item-title-row">
                <h3 className="module-item-title">
                  {rep.metric}
                </h3>
                <span
                  className={`status-pill ${
                    rep.health === "Optimal" ? "status-instock" : "status-preferred"
                  }`}
                >
                  {rep.health}
                </span>
              </div>
              <p className="module-item-desc">
                {rep.description}
              </p>
            </div>

            <div className="report-metrics-strip">
              <div className="report-metric-col">
                <span className="pricing-metric-label">Benchmark</span>
                <div className="report-metric-bench">
                  {rep.targetValue}
                </div>
              </div>

              <div className="report-metric-col">
                <span className="pricing-metric-label">Actual Result</span>
                <div className="report-metric-val">
                  {rep.currentValue}
                </div>
              </div>

              <div className="report-metric-col">
                <span className="pricing-metric-label">Variance</span>
                <div className="report-metric-variance">
                  {rep.variance}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

