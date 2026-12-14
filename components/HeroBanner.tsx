"use client";

import React, { useState } from "react";

interface HeroBannerProps {
  isSampleDataMode: boolean;
  onSetSampleDataMode: (live: boolean) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  isSampleDataMode,
  onSetSampleDataMode,
}) => {
  const [isContextOpen, setIsContextOpen] = useState<boolean>(false);

  return (
    <section
      className="workspace-intro-wrap"
      aria-label="Workspace Header & Planning Context"
    >
      <div className="workspace-intro-row">
        <div className="workspace-intro-titles">
          <div className="editorial-eyebrow-pill">
            <span className="eyebrow-dot" aria-hidden="true" />
            <span>Rolling 7-Day Supply Engine</span>
          </div>
          <h1 className="workspace-hero-h1">
            Demand Forecast &amp; Supply Balance
          </h1>
          <p className="workspace-hero-sub">
            Reconciling completed dessert cup sales against perishable dairy cream, graham crust, strawberry toppings, and cup packaging.
          </p>
        </div>

        <div className="workspace-intro-controls">
          {/* Segmented Model / Wireframe Switcher */}
          <div
            className="segmented-mode-control"
            role="group"
            aria-label="Dashboard Data Mode"
          >
            <button
              type="button"
              className={`segmented-btn ${isSampleDataMode ? "is-active" : ""}`}
              onClick={() => onSetSampleDataMode(true)}
            >
              Live Model
            </button>
            <button
              type="button"
              className={`segmented-btn ${!isSampleDataMode ? "is-active" : ""}`}
              onClick={() => onSetSampleDataMode(false)}
            >
              Wireframe (--)
            </button>
          </div>

          {/* Expandable Planning Context Drawer Toggle */}
          <button
            type="button"
            className={`context-toggle-btn ${isContextOpen ? "is-open" : ""}`}
            onClick={() => setIsContextOpen((prev) => !prev)}
            aria-expanded={isContextOpen}
          >
            <span>Planning Context</span>
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                transform: isContextOpen ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 0.35s cubic-bezier(0.32, 0.72, 0, 1)",
              }}
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
        </div>
      </div>

      {isContextOpen && (
        <div className="bezel-shell context-drawer-shell">
          <div className="bezel-core context-drawer-core">
            <div className="context-narrative-grid">
              <div className="context-narrative-col">
                <span className="context-col-label">Supply Chain Objective</span>
                <p className="context-col-copy">
                  Eliminates manual guesswork during peak sales, school events, and holidays to prevent stockouts of fast-moving dessert cups and overstock/spoilage of slow-moving perishable materials.
                </p>
              </div>
              <div className="context-narrative-col">
                <span className="context-col-label">Integrated Decision Engine</span>
                <p className="context-col-copy">
                  Connects completed daily/weekly sales history, 7-day moving-average demand forecasts, promotional overrides, recipe-based ingredient conversions, and supplier lead times into one unified ledger.
                </p>
              </div>
            </div>

            <div className="context-bom-strip">
              <span className="context-bom-label">Core Bill of Materials</span>
              <div className="context-bom-pills">
                <span className="editorial-tag-pill">Graham Crackers</span>
                <span className="editorial-tag-pill">Creamy Filling</span>
                <span className="editorial-tag-pill">Strawberry Toppings</span>
                <span className="editorial-tag-pill">Transparent Cups (12oz / 16oz)</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
