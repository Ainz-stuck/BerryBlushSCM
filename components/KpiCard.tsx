"use client";

import React from "react";
import { KpiCardItem } from "@/types";

interface KpiCardProps {
  card: KpiCardItem;
}

export const KpiCard: React.FC<KpiCardProps> = ({ card }) => {

  const renderIcon = (type: KpiCardItem["iconType"]) => {
    const props = {
      width: 17,
      height: 17,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.35,
      strokeLinecap: "round" as const,
      strokeLinejoin: "round" as const,
      "aria-hidden": true,
    };

    switch (type) {
      case "cup":
        return (
          <svg {...props}>
            <path d="M18 6H6l1.2 12.4a2 2 0 0 0 2 1.6h5.6a2 2 0 0 0 2-1.6L18 6Z" />
            <path d="M5 6h14" />
            <path d="M10 2.5a2 2 0 0 0 4 0" />
          </svg>
        );
      case "shortage":
        return (
          <svg {...props}>
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <circle cx="12" cy="17" r="0.6" fill="currentColor" />
          </svg>
        );
      case "slow":
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="9.5" />
            <polyline points="12 7 12 12 8.5 14" />
          </svg>
        );
      case "purchase":
        return (
          <svg {...props}>
            <rect x="2.5" y="7" width="19" height="13.5" rx="2" />
            <path d="M16 20.5V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v15.5" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <article className="bezel-shell kpi-bezel-shell" aria-label={card.title}>
      <div className="bezel-core kpi-bezel-core">
        <div className="kpi-card-top">
          <div className="kpi-title-group">
            <span className="kpi-title">{card.title}</span>
            <span className="kpi-subtitle">{card.subtitle}</span>
          </div>
          <div className="kpi-icon-ring">{renderIcon(card.iconType)}</div>
        </div>

        <div className="kpi-metric-row">
          <span className="kpi-value-placeholder">{card.value}</span>
        </div>

        <div className="kpi-footer-meta">
          <span
            className={`status-pill status-${card.badgeType}`}
            title={card.formulaBadge ? `Formula: ${card.formulaBadge}` : undefined}
          >
            <span className="status-dot" aria-hidden="true" />
            {card.formulaBadge || card.badgeText}
          </span>
          <p className="kpi-metric-detail">{card.metricDetail}</p>
        </div>
      </div>
    </article>
  );
};

