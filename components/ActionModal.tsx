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
      <div className="bezel-shell modal-bezel-shell" onClick={(e) => e.stopPropagation()}>
        <div className="bezel-core modal-content">
          <div className="modal-header">
            <div className="modal-title-group">
              <div className="modal-icon-badge">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 11 12 14 22 4" />
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                </svg>
              </div>
              <div>
                <h3 id="modal-action-title" className="modal-title">
                  {action.previewTitle}
                </h3>
                <span className="modal-eyebrow-sub">
                  Berry Blush Supply Chain Workflow
                </span>
              </div>
            </div>

            <button
              type="button"
              className="modal-close-btn"
              onClick={onClose}
              aria-label="Close dialog"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className="modal-body">
            <p className="modal-detail-text">{action.operationalDetail}</p>

            <div className="modal-checklist-card">
              <span className="modal-checklist-title">Verification Checkpoints</span>
              {action.keyCheckpoints.map((pt, idx) => (
                <div key={idx} className="modal-checklist-item">
                  <span className="modal-check-bullet">&bull;</span>
                  <span>{pt}</span>
                </div>
              ))}
            </div>

            <div className="modal-operator-strip">
              <span>Operator: <strong>{currentRole}</strong></span>
              <span>Channel: <em>Staff-Encoded Social Feeds</em></span>
            </div>
          </div>

          <div className="modal-footer">
            <span className="modal-status-label">Ready for sign-off</span>
            <button type="button" className="modal-primary-btn" onClick={onClose}>
              Acknowledge &amp; Return
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

