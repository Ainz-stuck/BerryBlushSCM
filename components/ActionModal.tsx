"use client";

import React, { useEffect } from "react";
import type { PlanningActionItem, StaffRoleType } from "@/types";
import { ROLE_ALLOWED_VIEWS } from "@/components/Sidebar";

interface ActionModalProps {
  action: PlanningActionItem | null;
  currentRole: StaffRoleType;
  onClose: () => void;
  onNavigateModule?: (tabId: string) => void;
}

export const ActionModal: React.FC<ActionModalProps> = ({
  action,
  currentRole,
  onClose,
  onNavigateModule,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && action) {
        onClose();
      }
    };
    if (action) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [action, onClose]);

  if (!action) return null;

  const targetTab = action.targetTab;
  const canNavigateTarget =
    Boolean(targetTab && onNavigateModule) &&
    (ROLE_ALLOWED_VIEWS[currentRole] ?? []).includes(targetTab ?? "");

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
                  Berry Blush Live Database Evaluation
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
              <span className="modal-checklist-title">Live Line Items &amp; Verification</span>
              {action.keyCheckpoints.map((pt, idx) => (
                <div key={idx} className="modal-checklist-item">
                  <span className="modal-check-bullet">&bull;</span>
                  <span>{pt}</span>
                </div>
              ))}
            </div>

            <div className="modal-operator-strip">
              <span>Operator: <strong>{currentRole}</strong></span>
              <span>Source: <em>Supabase PostgreSQL</em></span>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-cancel" onClick={onClose}>
              Close
            </button>
            {canNavigateTarget && (
              <button
                type="button"
                className="modal-primary-btn"
                onClick={() => {
                  if (targetTab) onNavigateModule?.(targetTab);
                  onClose();
                }}
              >
                Open Workspace Module &rarr;
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
