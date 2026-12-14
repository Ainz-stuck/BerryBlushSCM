"use client";

import React, { useState } from "react";
import { MaterialRecipeConversion } from "@/types";

const CORE_BOM_TAGS = [
  { name: "Graham Crackers", spec: "Crust base (40g-55g/cup)" },
  { name: "Creamy Filling", spec: "Dairy blend (90g-130g/cup, 3d shelf life)" },
  { name: "Strawberry Toppings", spec: "Fresh compote (30g-45g/cup, high perishability)" },
  { name: "Transparent Cups", spec: "Food-grade cups & dome lids (3-5d lead time)" },
];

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
    <section className="forecast-review-card" aria-label="Forecast Review and Planning Logic Panel">
      <div className="panel-header-bar">
        <div className="panel-header-titles">
          <h3 className="panel-title">Forecast Review</h3>
          <span className="panel-subtitle">Planning Engine Parameters &amp; Bill of Materials Conversion</span>
        </div>
        <span
          className={`panel-chip-pill ${isSampleDataMode ? "chip-live" : "chip-engine"}`}
        >
          {isSampleDataMode ? "Calculated Live" : "Engine Active"}
        </span>
      </div>

      <div className="review-card-body">
        {/* Diagnostic Block 1: Promotion or event */}
        <div className="review-param-item">
          <div className="param-label-row">
            <span className="param-title">Promotion or event</span>
            <span className="param-tag tag-berry">
              {isSampleDataMode || selectedPromo ? "Active Override" : "Manual Governance"}
            </span>
          </div>

          <div className="param-value-box">
            <span className="param-value-text">
              {selectedPromo
                ? selectedPromo
                : isSampleDataMode
                ? "Campus Sports Festival (+60% Surge applied)"
                : "[No event selected]"}
            </span>
            <button
              type="button"
              className="param-secondary-action-btn"
              onClick={() => setShowOverrideModal(true)}
              aria-label="Select School Event or Holiday Override"
            >
              Select School Event / Holiday Override &rarr;
            </button>
          </div>

          <p className="param-helper-text">
            <strong>Governance Rule:</strong> Promotional adjustments require manual Owner/Planner approval rather than automatic AI prediction to avoid speculative over-purchasing of perishable dairy and fruit.
          </p>
        </div>

        {/* Diagnostic Block 2: Forecast method */}
        <div className="review-param-item">
          <div className="param-label-row">
            <span className="param-title">Forecast method</span>
            <span className="param-tag tag-outline">7-Day Rolling Window</span>
          </div>

          <div className="param-value-box">
            <span className="param-value-text">
              Moving average <span className="param-value-sub">(&Sigma; completed cups sold in last 7 days &divide; 7)</span>
            </span>
            <span className="param-stat-badge">
              {isSampleDataMode ? "Rolling Mean: 74.3 cups/day" : "Trailing 7-Day Window"}
            </span>
          </div>

          <p className="param-helper-text">
            Standard baseline method for artisanal dessert cups; smoothing trailing completed orders while filtering out cancelled requests.
          </p>
        </div>

        {/* Diagnostic Block 3: Data quality */}
        <div className="review-param-item">
          <div className="param-label-row">
            <span className="param-title">Data quality</span>
            <span className={`param-tag ${isSampleDataMode ? "tag-emerald" : "tag-amber"}`}>
              {isSampleDataMode ? "High Confidence" : "Provisional / Low Confidence"}
            </span>
          </div>

          <div className={`param-value-box ${isSampleDataMode ? "box-emerald" : "box-amber"}`}>
            <div className="data-quality-status-row">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                {isSampleDataMode ? (
                  <path d="M20 6 9 17l-5-5" />
                ) : (
                  <>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </>
                )}
              </svg>
              <span className="data-quality-title">
                {isSampleDataMode ? "7 / 7 Operating Days Verified" : "Insufficient history until available"}
              </span>
            </div>
            <span className="param-stat-badge">
              {isSampleDataMode ? "7-Day Sales Validated" : "< 7 Operating Days"}
            </span>
          </div>

          <p className="param-helper-text">
            Shows &apos;Provisional / Low Confidence&apos; when fewer than 7 reliable operating days are recorded; no unverified seasonal patterns are claimed.
          </p>
        </div>

        {/* Diagnostic Block 4: Required materials (Recipe-based conversion) */}
        <div className="review-param-item">
          <div className="param-label-row">
            <div className="param-title-with-tooltip">
              <span className="param-title">Required materials: Recipe-based conversion</span>
              <span
                className="param-tooltip-trigger"
                title="Supply-Gap Formula: Projected Available = On-Hand − Confirmed Reservations + Expected PO Receipts before need date"
                aria-label="Supply-Gap Formula Tooltip"
              >
                ℹ
              </span>
            </div>
            <span className="param-tag tag-berry">Bill of Materials</span>
          </div>

          {/* Micro-tags for core Bill of Materials */}
          <div className="bom-micro-tags-grid">
            {CORE_BOM_TAGS.map((tag) => (
              <div key={tag.name} className="bom-micro-tag-chip" title={`${tag.name}: ${tag.spec}`}>
                <span className="bom-tag-bullet">&bull;</span>
                <strong className="bom-tag-name">{tag.name}</strong>
              </div>
            ))}
          </div>

          {/* Supply-Gap Formula Callout */}
          <div className="supply-gap-formula-card">
            <div className="supply-gap-formula-header">
              <span className="formula-icon">ƒ</span>
              <span className="formula-label">Supply-Gap Formula</span>
            </div>
            <code className="supply-gap-formula-code">
              Projected Available = On-Hand &minus; Confirmed Reservations + Expected PO Receipts before need date
            </code>
          </div>

          {/* Conversion Table / Grid */}
          <div className="materials-bom-box">
            <div className="materials-bom-header">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              <span>Recipe Conversion Target ({isSampleDataMode ? "520 Projected Units" : "Baseline Specification"})</span>
            </div>

            <div className="materials-grid">
              {materials.map((mat) => (
                <div key={mat.name} className="material-chip">
                  <span className="material-chip-name">{mat.name}</span>
                  <span className="material-chip-detail">{mat.conversionFormula}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="param-helper-text">
            Recipe engine converts forecasted dessert cups into precise purchase requirements for crushed grahams, cream, fruit toppings, and plastic cup packaging.
          </p>
        </div>
      </div>

      {/* Manual Override Dialog */}
      {showOverrideModal && (
        <div className="override-modal-backdrop" onClick={() => setShowOverrideModal(false)}>
          <div
            className="override-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-labelledby="override-modal-title"
          >
            <div className="override-modal-header">
              <div>
                <h4 id="override-modal-title" className="override-modal-title">Select School Event / Holiday Override</h4>
                <p className="override-modal-sub">Demand Planner / Owner Manual Override Authorization</p>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowOverrideModal(false)}
                aria-label="Close dialog"
              >
                &times;
              </button>
            </div>

            <div className="override-modal-body">
              <p className="override-notice-box">
                <strong>Planner Authorization Required:</strong> Automatic AI surge estimation is disabled for dessert cup operations. Overrides directly alter supplier purchase order triggers.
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
                Clear Override ([No event selected])
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setShowOverrideModal(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
