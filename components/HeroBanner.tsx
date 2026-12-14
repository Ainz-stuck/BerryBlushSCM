"use client";

import React, { useState } from "react";

export const HeroBanner: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  return (
    <section
      className={`hero-banner-card ${isCollapsed ? "collapsed" : ""}`}
      aria-label="System Overview & Supply Chain Context Banner"
    >
      <div className="hero-banner-top">
        <div className="hero-titles-wrap">
          <div className="hero-system-eyebrow">
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <path d="M12 2v20" />
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
            Primary System Function: Demand Forecasting
          </div>

          <h2 className="hero-main-title">
            Inventory and Order Management System for Berry Blush Delight Cups
          </h2>

          <p className="hero-subtitle">
            An E-Commerce Supply Chain Solution &mdash; Continuous Stockout Prevention &amp; Recipe Balancing
          </p>
        </div>

        <div className="hero-top-controls">
          <div className="hero-badge-tag" title="7-Day rolling sales average smoothing calculation">
            <span className="hero-badge-dot" aria-hidden="true" />
            <div>
              <div className="hero-badge-text-title">Active SCM Model</div>
              <div className="hero-badge-text-val">7-Day Moving Avg</div>
            </div>
          </div>

          {/* Interactive Collapse/Expand Toggle Button */}
          <button
            type="button"
            className="hero-collapse-btn"
            onClick={() => setIsCollapsed((prev) => !prev)}
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? "Expand supply chain problem & solution banner" : "Collapse context banner"}
            title={isCollapsed ? "Expand details" : "Collapse details"}
          >
            <span className="collapse-btn-text">{isCollapsed ? "Expand Context" : "Collapse"}</span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                transform: isCollapsed ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
              }}
              aria-hidden="true"
            >
              <polyline points="18 15 12 9 6 15"></polyline>
            </svg>
          </button>
        </div>
      </div>

      {/* Collapsible Content Body */}
      {!isCollapsed && (
        <div className="hero-collapsible-body">
          {/* Problem & Solution Narrative Split */}
          <div className="hero-banner-grid">
            <div className="hero-narrative-block">
              <div className="hero-narrative-tag tag-problem">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                Supply Chain Objective
              </div>
              <p className="hero-narrative-p">
                Eliminates manual guesswork during peak sales, school events, and holidays to prevent frequent stockouts of fast-moving dessert cups and overstock/spoilage of slow-moving perishable materials.
              </p>
            </div>

            <div className="hero-narrative-block">
              <div className="hero-narrative-tag tag-solution">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                Integrated Decision Engine
              </div>
              <p className="hero-narrative-p">
                Connects completed daily/weekly sales history, 7-day moving-average demand forecasts, promotional overrides, recipe-based ingredient conversions, and supplier lead times into one unified planning view.
              </p>
            </div>
          </div>

          {/* Dessert Concept Ingredient Tags */}
          <div className="hero-ingredients-strip">
            <span className="hero-ingredients-label">Tracked Bill of Materials (BOM):</span>
            <span className="hero-ingredient-pill">Layered Graham Crackers</span>
            <span className="hero-ingredient-pill">Creamy Filling</span>
            <span className="hero-ingredient-pill">Strawberry Toppings</span>
            <span className="hero-ingredient-pill">Transparent Cups (12oz / 16oz)</span>
          </div>
        </div>
      )}
    </section>
  );
};
