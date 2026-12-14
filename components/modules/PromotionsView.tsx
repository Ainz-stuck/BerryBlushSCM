"use client";

import React from "react";
import { MOCK_PROMOTIONS } from "@/data/mockData";

export const PromotionsView: React.FC = () => {
  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20" />
              <path d="m17 5-5-3-5 3v14l5 3 5-3V5Z" />
            </svg>
            Promotions &amp; Event Overrides
          </h2>
          <span className="module-header-subtitle">
            Manual demand surge coefficients for school festivals, holiday seasons, and social flash sales
          </span>
        </div>
      </div>

      <div className="module-content-body module-list-stack">
        {MOCK_PROMOTIONS.map((promo) => (
          <div key={promo.id} className="module-item-card">
            <div className="module-item-info">
              <div className="module-item-title-row">
                <h3 className="module-item-title">
                  {promo.eventName}
                </h3>
                <span
                  className={`status-pill ${
                    promo.status === "Active"
                      ? "status-instock"
                      : promo.status === "Upcoming"
                      ? "status-active"
                      : "status-reorder"
                  }`}
                >
                  {promo.status}
                </span>
              </div>
              <p className="module-item-desc">
                {promo.notes}
              </p>
              <div className="module-item-target">
                Target Product: {promo.targetProduct}
              </div>
            </div>

            <div className="module-item-stats">
              <div className="pricing-metric-label">
                Surge Multiplier
              </div>
              <div className="module-item-surge-val">
                {promo.demandSurgeMultiplier}
              </div>
              <div className="module-item-sub">
                {promo.dateRange}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

