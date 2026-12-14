"use client";

import React, { useEffect } from "react";
import { PlanningActionItem, StaffRoleType } from "@/types";

interface ActionModalProps {
  action: PlanningActionItem | null;
  currentRole: StaffRoleType;
  onClose: () => void;
}

export const ActionModal: React.FC<ActionModalProps> = ({
  action,
  currentRole,
  onClose,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    if (action) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [action, onClose]);

  if (!action) return null;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-action-title"
      onClick={onClose}
    >
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-group">
            <div className="modal-icon-badge">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="9 11 12 14 22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </div>
            <div>
              <h3 id="modal-action-title" className="modal-title">
                {action.previewTitle}
              </h3>
              <span style={{ fontSize: "11px", color: "var(--text-slate-500)" }}>
                Berry Blush SCM Operational Planning Workflow
              </span>
            </div>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-detail-text">{action.operationalDetail}</p>

          <div className="modal-checklist-card">
            <span className="modal-checklist-title">Planning Verification Checkpoints:</span>
            {action.keyCheckpoints.map((pt, idx) => (
              <div key={idx} className="modal-checklist-item">
                <span className="modal-check-bullet">&bull;</span>
                <span>{pt}</span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11.5px", color: "var(--text-slate-600)", backgroundColor: "var(--color-berry-tint)", padding: "8px 12px", borderRadius: "6px", border: "1px solid var(--color-berry-border)" }}>
            <span>Active Operator: <strong>{currentRole}</strong></span>
            <span>Simulation Status: <em>Awaiting Live Sales Feed</em></span>
          </div>
        </div>

        <div className="modal-footer">
          <span className="modal-status-label">Next Step: Synchronize Social POS Feed</span>
          <button type="button" className="modal-primary-btn" onClick={onClose}>
            Acknowledge &amp; Return to Forecast
          </button>
        </div>
      </div>
    </div>
  );
};

