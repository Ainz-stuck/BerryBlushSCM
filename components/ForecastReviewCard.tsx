"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DashboardWorkspaceData } from "@/types";
import { applyForecastOverrideAction } from "@/app/actions/scm";

interface ForecastReviewCardProps {
  workspace: DashboardWorkspaceData;
  isSampleDataMode?: boolean;
}

export const ForecastReviewCard: React.FC<ForecastReviewCardProps> = ({
  workspace,
  isSampleDataMode = true,
}) => {
  const router = useRouter();
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideError, setOverrideError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const canApprovePromo =
    workspace.currentUser.role === "Owner / Demand Planner" ||
    workspace.currentUser.role === "Administrator";

  const isVerifiedWindow =
    isSampleDataMode && workspace.operatingDaysCount >= 7;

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
    <section className="bezel-shell" aria-label="Forecast Review and Planning Logic Panel">
      <div className="bezel-core forecast-review-core">
        <div className="panel-header-bar">
          <div className="panel-header-titles">
            <h2 className="panel-title">Forecast Review</h2>
            <span className="panel-subtitle">Live moving-average checks &amp; BOM gap balance</span>
          </div>
          <span
            className={`status-pill ${isVerifiedWindow ? "status-instock" : "status-reorder"}`}
          >
            <span className="status-dot" aria-hidden="true" />
            {isSampleDataMode
              ? isVerifiedWindow
                ? "Calculated Live"
                : "Low History"
              : "Schema View"}
          </span>
        </div>

        <div className="review-card-body">
          {/* 1. Promotion or event override */}
          <div className="review-param-item">
            <div className="param-label-row">
              <span className="param-title">Promotion or event</span>
              <span className="editorial-tag-pill">
                {workspace.activePromoLabel ? "Override Applied" : "Manual Governance"}
              </span>
            </div>

            <div className="param-value-box">
              <span className="param-value-text">
                {isSampleDataMode
                  ? workspace.activePromoLabel ?? "Baseline (No override selected)"
                  : "[No event selected]"}
              </span>
              {canApprovePromo && (
                <button
                  type="button"
                  className="param-secondary-action-btn"
                  onClick={() => setShowOverrideModal(true)}
                  aria-label="Select School Event or Holiday Override"
                >
                  Select School Event / Holiday &rarr;
                </button>
              )}
            </div>

            <p className="param-helper-text">
              Promotional adjustments require manual Owner/Planner approval rather than automatic AI prediction.
            </p>
          </div>

          {/* 2. Forecast method */}
          <div className="review-param-item">
            <div className="param-label-row">
              <span className="param-title">Forecast method</span>
              <span className="editorial-tag-pill">7-Day Rolling Window</span>
            </div>

            <div className="param-value-box">
              <span className="param-value-text">
                Moving average <span className="param-value-sub">(&Sigma; completed 7d sales &divide; 7)</span>
              </span>
              <span className="param-stat-badge tabular-figure">
                {isSampleDataMode ? `${avgDaily.toFixed(1)} units/day` : "--"}
              </span>
            </div>
          </div>

          {/* 3. Data quality */}
          <div className="review-param-item">
            <div className="param-label-row">
              <span className="param-title">Data quality</span>
              <span className={`status-pill ${isVerifiedWindow ? "status-instock" : "status-reorder"}`}>
                <span className="status-dot" aria-hidden="true" />
                {isVerifiedWindow ? "Verified 7-Day Window" : "Provisional / Low Confidence"}
              </span>
            </div>

            <div className={`param-value-box ${isVerifiedWindow ? "box-emerald" : "box-amber"}`}>
              <div className="data-quality-status-row">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {isVerifiedWindow ? (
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
                  {isSampleDataMode
                    ? `${workspace.operatingDaysCount} / 7 Operating Days Logged`
                    : "Insufficient history until available"}
                </span>
              </div>
              <span className="param-stat-badge tabular-figure">
                {isSampleDataMode ? workspace.confidenceStatus : "< 7 Days"}
              </span>
            </div>

            <p className="param-helper-text">
              Shows &apos;Provisional / Low Confidence&apos; when fewer than 7 reliable operating days are recorded; cancelled orders are excluded.
            </p>
          </div>

          {/* 4. Required materials (Live BOM Conversion & Gap Formula) */}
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
              <span className="editorial-tag-pill">Live BOM Balance</span>
            </div>

            <div className="materials-grid">
              {workspace.materialGaps.slice(0, 4).map((gap) => (
                <div
                  key={gap.materialId}
                  className="material-chip"
                  title={`On-Hand: ${gap.onHandQty}, Reserved: ${gap.reservedQty}, Incoming PO: ${gap.incomingPoQty}`}
                >
                  <span className="material-chip-name">{gap.materialName}</span>
                  <span className="material-chip-detail tabular-figure">
                    {isSampleDataMode
                      ? `${gap.requiredQty} ${gap.unit} req · ${
                          gap.shortageQty > 0
                            ? `Short ${gap.shortageQty} ${gap.unit}`
                            : `Proj Avail ${gap.projectedAvailableQty} ${gap.unit}`
                        }`
                      : `Recipe × Forecast`}
                  </span>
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
                    <strong>Planner Authorization Required:</strong> Selecting an event updates PostgreSQL <code>demand_forecasts</code> immediately using the event surge multiplier.
                  </p>

                  {overrideError && (
                    <div className="auth-alert auth-alert-error">{overrideError}</div>
                  )}

                  <div className="override-events-list">
                    {workspace.promotions.map((promo) => (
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
                  </div>
                </div>

                <div className="override-modal-footer">
                  <button
                    type="button"
                    disabled={isPending}
                    className="btn-cancel"
                    onClick={() => handleSelectPromo(null)}
                  >
                    {isPending ? "Updating..." : "Clear Override (Baseline 1.0x)"}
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
          </div>
        )}
      </div>
    </section>
  );
};
