"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DashboardWorkspaceData } from "@/types";
import { applyForecastOverrideAction } from "@/app/actions/scm";
import { ROLE_ALLOWED_VIEWS } from "@/components/Sidebar";

interface ForecastReviewCardProps {
  workspace: DashboardWorkspaceData;
  onNavigateModule?: (viewId: string) => void;
}

export const ForecastReviewCard: React.FC<ForecastReviewCardProps> = ({
  workspace,
  onNavigateModule,
}) => {
  const router = useRouter();
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideError, setOverrideError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const canApprovePromo =
    workspace.currentUser.role === "Owner / Demand Planner";

  const isVerifiedWindow = workspace.operatingDaysCount >= 7;
  const allowedViews = ROLE_ALLOWED_VIEWS[workspace.currentUser.role] ?? [];

  const avgDaily = workspace.forecasts.reduce(
    (sum, r) => sum + r.dailyMovingAvg,
    0
  );

  const handleSelectPromo = (promoId: string | null) => {
    setOverrideError(null);
    startTransition(async () => {
      const res = await applyForecastOverrideAction(promoId);
      if (!res.ok) {
        setOverrideError(res.error ?? "Failed to update forecast override.");
        return;
      }
      setShowOverrideModal(false);
      router.refresh();
    });
  };

  return (
    <section className="bezel-core forecast-review-core" aria-label="Planning Summary">
      <div className="panel-header-bar">
        <div className="panel-header-titles">
          <h2 className="panel-title">Planning Summary</h2>
          <span className="panel-subtitle">Event overrides &amp; material coverage</span>
        </div>
        <span
          className={`status-pill ${isVerifiedWindow ? "status-instock" : "status-reorder"}`}
        >
          <span className="status-dot" aria-hidden="true" />
          {isVerifiedWindow ? "Verified" : "Low History"}
        </span>
      </div>

      <div className="review-card-body">
        {/* 1. Event Override */}
        <div className="review-param-item">
          <div className="param-label-row">
            <span className="param-title">Event Override</span>
            {workspace.activePromoLabel && (
              <span className="editorial-tag-pill">Active</span>
            )}
          </div>

          <div className="param-value-box">
            <span className="param-value-text">
              {workspace.activePromoLabel ?? "Baseline (No event selected)"}
            </span>
            {canApprovePromo && (
              <button
                type="button"
                className="param-secondary-action-btn"
                onClick={() => setShowOverrideModal(true)}
                aria-label="Select School Event or Holiday Override"
              >
                Select Event &rarr;
              </button>
            )}
          </div>
        </div>

        {/* 2. History Window */}
        <div className="review-param-item">
          <div className="param-label-row">
            <span className="param-title">History Window</span>
            <span className="editorial-tag-pill">7-Day Average</span>
          </div>

          <div className={`param-value-box ${isVerifiedWindow ? "box-emerald" : "box-amber"}`}>
            <div className="data-quality-status-row">
              <span className="data-quality-title">
                {`${workspace.operatingDaysCount} / 7 days recorded`}
              </span>
            </div>
            <span className="param-stat-badge tabular-figure">
              {`${avgDaily.toFixed(1)} cups/day`}
            </span>
          </div>
        </div>

        {/* 3. Material Watchlist */}
        <div className="review-param-item">
          <div className="param-label-row">
            <span className="param-title">Material Watchlist</span>
            <span className="editorial-tag-pill">Recipe Needs</span>
          </div>

          <div className="materials-grid">
            {[...workspace.materialGaps]
              .sort((a, b) => b.shortageQty - a.shortageQty || b.requiredQty - a.requiredQty)
              .slice(0, 4)
              .map((gap) => (
              <div
                key={gap.materialId}
                className="material-chip"
                title={`On-Hand: ${gap.onHandQty}, Reserved: ${gap.reservedQty}, Incoming PO: ${gap.incomingPoQty}`}
              >
                <span className="material-chip-name">{gap.materialName}</span>
                <span className="material-chip-detail tabular-figure">
                  {gap.shortageQty > 0
                    ? `${gap.requiredQty} ${gap.unit} req · Short ${gap.shortageQty} ${gap.unit}`
                    : `${gap.requiredQty} ${gap.unit} req · Covered`}
                </span>
              </div>
            ))}
          </div>
        </div>

        {onNavigateModule && (
          <div className="quick-links-row" aria-label="Quick module shortcuts">
            {allowedViews.includes("inventory") && (
              <button
                type="button"
                className="quick-link-btn"
                onClick={() => onNavigateModule("inventory")}
              >
                Open Inventory &rarr;
              </button>
            )}
            {allowedViews.includes("purchaseOrders") && (
              <button
                type="button"
                className="quick-link-btn"
                onClick={() => onNavigateModule("purchaseOrders")}
              >
                Open Purchase Orders &rarr;
              </button>
            )}
            {allowedViews.includes("promotions") && (
              <button
                type="button"
                className="quick-link-btn"
                onClick={() => onNavigateModule("promotions")}
              >
                Events &amp; Promos &rarr;
              </button>
            )}
          </div>
        )}
      </div>

      {/* Manual Override Dialog */}
      {showOverrideModal && (
        <div className="modal-overlay" onClick={() => setShowOverrideModal(false)}>
          <div
            className="bezel-core override-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="override-modal-title"
          >
            <div className="override-modal-header">
              <div>
                <h4 id="override-modal-title" className="override-modal-title">Event &amp; Holiday Override</h4>
                <p className="override-modal-sub">Select an event to adjust next 7-day demand</p>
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
              {overrideError && (
                <div className="auth-alert auth-alert-error">{overrideError}</div>
              )}

              <div className="override-events-list">
                {workspace.promotions
                  .filter((promo) => promo.status !== "Archived")
                  .map((promo) => (
                  <button
                    key={promo.id}
                    type="button"
                    disabled={isPending}
                    className="override-event-card"
                    onClick={() => handleSelectPromo(promo.id)}
                  >
                    <div className="override-event-header">
                      <strong>{promo.eventName}</strong>
                      <span className="override-surge-pill">
                        {promo.surgeMultiplier.toFixed(2)}x
                      </span>
                    </div>
                    <span className="override-date-text">
                      {promo.startDate} &ndash; {promo.endDate} ({promo.status})
                    </span>
                    {promo.notes && (
                      <p className="override-desc-text">{promo.notes}</p>
                    )}
                  </button>
                ))}
                {workspace.promotions.every((promo) => promo.status === "Archived") && (
                  <p className="override-desc-text">No active or upcoming promotions available.</p>
                )}
              </div>
            </div>

            <div className="override-modal-footer">
              <button
                type="button"
                disabled={isPending}
                className="btn-cancel"
                onClick={() => handleSelectPromo(null)}
              >
                {isPending ? "Updating..." : "Reset to Baseline"}
              </button>
              <button
                type="button"
                className="modal-primary-btn"
                onClick={() => setShowOverrideModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
