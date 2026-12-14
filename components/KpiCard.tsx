"use client";

import React from "react";
import { KpiCardItem } from "@/types";

interface KpiCardProps {
  card: KpiCardItem;
}

export const KpiCard: React.FC<KpiCardProps> = ({ card }) => {
  const renderIcon = (type: KpiCardItem["iconType"]) => {
    switch (type) {
      case "cup":
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M18 6H6l1.2 12.4a2 2 0 0 0 2 1.6h5.6a2 2 0 0 0 2-1.6L18 6Z" />
            <path d="M5 6h14" />
            <path d="M10 2a2 2 0 0 0 4 0" />
          </svg>
        );
      case "shortage":
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        );
      case "slow":
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 8 14" />
          </svg>
        );
      case "purchase":
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
            <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
          </svg>
        );
      default:
        return null;
    }
  };

  const accentClass = card.accentType ? `kpi-accent-${card.accentType}` : "kpi-accent-berry";

  return (
    <article className={`kpi-card ${accentClass}`} aria-label={card.title}>
      <div className="kpi-card-top">
        <div className="kpi-title-group">
          <span className="kpi-title">{card.title}</span>
          <div className="kpi-badges-row">
            <span className={`kpi-badge badge-${card.badgeType}`}>{card.badgeText}</span>
            {card.formulaBadge && (
              <span className="kpi-formula-badge" title={`Calculation Logic: ${card.formulaBadge}`}>
                <span className="kpi-fx-symbol">ƒ</span> {card.formulaBadge}
              </span>
            )}
          </div>
        </div>
        <div className="kpi-icon-bubble">{renderIcon(card.iconType)}</div>
      </div>

      <div className="kpi-metric-row">
        <span className="kpi-value-placeholder">{card.value}</span>
      </div>

      <div className="kpi-progress-bar-wrap" aria-hidden="true">
        <div className={`kpi-progress-bar-fill fill-${card.badgeType}`} />
      </div>

      <div className="kpi-footer-note">
        <strong className="kpi-subtitle">{card.subtitle}</strong>
        <p className="kpi-metric-detail">{card.metricDetail}</p>
      </div>
    </article>
  );
};

