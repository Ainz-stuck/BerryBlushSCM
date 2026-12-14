"use client";

import React, { useState } from "react";
import { MaterialRecipeConversion } from "@/types";

const WIREFRAME_MATERIALS: MaterialRecipeConversion[] = [
  {
    name: "Graham Crackers",
    unit: "Grams / Packets",
    usagePerCup: "40g - 55g per cup",
    conversionFormula: "Forecasted Cups × 45g (avg base crust)",
    stockStatus: "Pending live sales run",
  },
  {
    name: "Creamy Filling",
    unit: "Kilograms / Batches",
    usagePerCup: "90g - 130g per cup",
    conversionFormula: "Forecasted Cups × 105g (dairy blend)",
    stockStatus: "Short shelf-life (3 days chilled)",
  },
  {
    name: "Strawberry Toppings",
    unit: "Kilograms / Tubs",
    usagePerCup: "30g - 45g compote",
    conversionFormula: "Forecasted Cups × 35g (berry compote)",
    stockStatus: "High freshness perishability",
  },
  {
    name: "Transparent Cups & Lids",
    unit: "Units / Sleeves",
    usagePerCup: "1 cup + 1 dome lid",
    conversionFormula: "Forecasted Cups × 1.05 (with 5% buffer)",
    stockStatus: "Packaging lead time: 3-5 days",
  },
];

const SAMPLE_MATERIALS: MaterialRecipeConversion[] = [
  {
    name: "Graham Crackers",
    unit: "Kilograms",
    usagePerCup: "45g avg",
    conversionFormula: "23.4 kg required (18.5 kg in stock • Gap: 4.9 kg)",
    stockStatus: "Reorder scheduled",
  },
  {
    name: "Creamy Filling",
    unit: "Kilograms",
    usagePerCup: "105g avg",
    conversionFormula: "54.6 kg required (9.4 kg in stock • Deficit: 45.2 kg)",
    stockStatus: "PO #BB-2026-089 pending",
  },
  {
    name: "Strawberry Toppings",
    unit: "Kilograms",
    usagePerCup: "35g avg",
    conversionFormula: "18.2 kg required (6.8 kg in stock • Deficit: 11.4 kg)",
    stockStatus: "Batch #SB-204 active",
  },
  {
    name: "Transparent Cups & Lids",
    unit: "Units",
    usagePerCup: "1 cup + 1 lid",
    conversionFormula: "546 pcs required (180 in stock • PO In-Transit: 500 pcs)",
    stockStatus: "Delivery Nov 7",
  },
];

interface ForecastReviewCardProps {
  isSampleDataMode?: boolean;
}

export const ForecastReviewCard: React.FC<ForecastReviewCardProps> = ({
  isSampleDataMode = false,
}) => {
  const [selectedPromo, setSelectedPromo] = useState<string | null>(null);
  const [showOverrideModal, setShowOverrideModal] = useState<boolean>(false);

  const materials = isSampleDataMode ? SAMPLE_MATERIALS : WIREFRAME_MATERIALS;

  return (
    <section className="bezel-shell" aria-label="Forecast Review and Planning Logic Panel">
      <div className="bezel-core forecast-review-core">
        <div className="panel-header-bar">
          <div className="panel-header-titles">
            <h2 className="panel-title">Forecast Review</h2>
            <span className="panel-subtitle">Planning parameters &amp; recipe BOM conversion</span>
          </div>
          <span
            className={`status-pill ${isSampleDataMode ? "status-instock" : "status-reorder"}`}
          >
            <span className="status-dot" aria-hidden="true" />
            {isSampleDataMode ? "Calculated Live" : "Awaiting History"}
          </span>
        </div>

        <div className="review-card-body">
          {/* Diagnostic Block 1: Promotion or event */}
          <div className="review-param-item">
            <div className="param-label-row">
              <span className="param-title">Promotion or event</span>
              <span className="editorial-tag-pill">
                {isSampleDataMode || selectedPromo ? "Planner Override" : "Manual Governance"}
              </span>
            </div>

            <div className="param-value-box">
              <span className="param-value-text">
                {selectedPromo
                  ? selectedPromo
                  : isSampleDataMode
                  ? "Campus Sports Festival (+60% Surge)"
                  : "[No event selected]"}
              </span>
              <button
                type="button"
                className="param-secondary-action-btn"
                onClick={() => setShowOverrideModal(true)}
                aria-label="Select School Event or Holiday Override"
              >
                Select School Event / Holiday &rarr;
              </button>
            </div>

            <p className="param-helper-text">
              Promotional adjustments require manual Owner/Planner approval rather than automatic AI prediction.
            </p>
          </div>

          {/* Diagnostic Block 2: Forecast method */}
          <div className="review-param-item">
            <div className="param-label-row">
              <span className="param-title">Forecast method</span>
              <span className="editorial-tag-pill">7-Day Rolling Window</span>
            </div>

            <div className="param-value-box">
              <span className="param-value-text">
                Moving average <span className="param-value-sub">(&Sigma; 7-day sales &divide; 7)</span>
              </span>
              <span className="param-stat-badge tabular-figure">
                {isSampleDataMode ? "74.3 cups/day" : "7-Day Baseline"}
              </span>
            </div>
          </div>

          {/* Diagnostic Block 3: Data quality */}
          <div className="review-param-item">
            <div className="param-label-row">
              <span className="param-title">Data quality</span>
              <span className={`status-pill ${isSampleDataMode ? "status-instock" : "status-reorder"}`}>
                <span className="status-dot" aria-hidden="true" />
                {isSampleDataMode ? "Verified 7-Day Window" : "Provisional / Low Confidence"}
              </span>
            </div>

            <div className={`param-value-box ${isSampleDataMode ? "box-emerald" : "box-amber"}`}>
              <div className="data-quality-status-row">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {isSampleDataMode ? (
                    <path d="M20 6 9 17l-5-5" />
                  ) : (
                    <>
                      <circle cx="12" cy="12" r="9.5" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <circle cx="12" cy="16" r="0.6" fill="currentColor" />
                    </>
                  )}
                </svg>
                <span className="data-quality-title">
                  {isSampleDataMode ? "7 / 7 Operating Days Verified" : "Insufficient history until available"}
                </span>
              </div>
              <span className="param-stat-badge tabular-figure">
                {isSampleDataMode ? "MAPE 7.6%" : "< 7 Days"}
              </span>
            </div>

            <p className="param-helper-text">
              Shows &apos;Provisional / Low Confidence&apos; when fewer than 7 reliable operating days are recorded; no unverified seasonal patterns are claimed.
            </p>
          </div>

          {/* Diagnostic Block 4: Required materials */}
          <div className="review-param-item">
            <div className="param-label-row">
              <div className="param-title-with-tooltip">
                <span className="param-title">Required materials &middot; Recipe BOM</span>
                <span
                  className="param-tooltip-trigger"
                  title="Projected Available = On-Hand − Confirmed Reservations + Expected PO Receipts before need date"
                  aria-label="Supply-Gap Formula Tooltip"
                >
                  ?
                </span>
              </div>
              <span className="editorial-tag-pill">Recipe Conversion</span>
            </div>

            <div className="materials-grid">
              {materials.map((mat) => (
                <div key={mat.name} className="material-chip" title={mat.stockStatus}>
                  <span className="material-chip-name">{mat.name}</span>
                  <span className="material-chip-detail tabular-figure">{mat.conversionFormula}</span>
                </div>
              ))}
            </div>

            <div className="supply-gap-formula-card">
              <span className="formula-label">Supply-Gap Formula</span>
              <code className="supply-gap-formula-code">
                Projected Available = On-Hand &minus; Confirmed Reservations + Expected PO Receipts before need date
              </code>
            </div>
          </div>
        </div>

        {/* Manual Override Dialog */}
        {showOverrideModal && (
          <div className="modal-overlay" onClick={() => setShowOverrideModal(false)}>
            <div
              className="bezel-shell override-bezel-shell"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="override-modal-title"
            >
              <div className="bezel-core override-modal-dialog">
                <div className="override-modal-header">
                  <div>
                    <h4 id="override-modal-title" className="override-modal-title">School Event &amp; Holiday Override</h4>
                    <p className="override-modal-sub">Manual Owner / Demand Planner Authorization</p>
                  </div>
                  <button
                    type="button"
                    className="modal-close-btn"
                    onClick={() => setShowOverrideModal(false)}
                    aria-label="Close dialog"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>

                <div className="override-modal-body">
                  <p className="override-notice-box">
                    <strong>Planner Authorization Required:</strong> Automatic AI surge estimation is disabled. Manual overrides directly recalculate supplier purchase advisories.
                  </p>

                  <div className="override-events-list">
                    {[
                      {
                        title: "University Sports Festival",
                        date: "Nov 14 - Nov 16",
                        surge: "+60% Surge",
                        desc: "High foot traffic on campus; heavy demand for Mini (8oz) & Classic (12oz) cups.",
                      },
                      {
                        title: "Alumni Homecoming Weekend",
                        date: "Nov 21 - Nov 23",
                        surge: "+45% Surge",
                        desc: "Pre-order bundles for alumni gatherings; spikes demand for Celebration Packs.",
                      },
                      {
                        title: "National Valentine / Sweetest Day Promo",
                        date: "Dec 01 - Dec 05",
                        surge: "+80% Surge",
                        desc: "Peak holiday strawberry compote and deluxe cream reservation wave.",
                      },
                    ].map((event) => (
                      <button
                        key={event.title}
                        type="button"
                        className="override-event-card"
                        onClick={() => {
                          setSelectedPromo(`${event.title} (${event.surge})`);
                          setShowOverrideModal(false);
                        }}
                      >
                        <div className="override-event-header">
                          <strong>{event.title}</strong>
                          <span className="override-surge-pill">{event.surge}</span>
                        </div>
                        <span className="override-date-text">{event.date}</span>
                        <p className="override-desc-text">{event.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="override-modal-footer">
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={() => {
                      setSelectedPromo(null);
                      setShowOverrideModal(false);
                    }}
                  >
                    Clear Override
                  </button>
                  <button
                    type="button"
                    className="modal-primary-btn"
                    onClick={() => setShowOverrideModal(false)}
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
