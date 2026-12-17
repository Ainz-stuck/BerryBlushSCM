"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DashboardWorkspaceData } from "@/types";
import {
  applyForecastOverrideAction,
  deletePromotionAction,
  upsertPromotionAction,
} from "@/app/actions/scm";
import { manilaDateDaysFromNow } from "@/lib/dates";

interface PromotionsViewProps {
  workspace: DashboardWorkspaceData;
}

export const PromotionsView: React.FC<PromotionsViewProps> = ({ workspace }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const [eventName, setEventName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [surgeMultiplier, setSurgeMultiplier] = useState("1.40");
  const [targetProductId, setTargetProductId] = useState("");
  const [status, setStatus] = useState("Upcoming");
  const [notes, setNotes] = useState("");

  const toggleAddForm = () => {
    setEditingId(null);
    setEventName("");
    setSurgeMultiplier("1.40");
    setTargetProductId("");
    setStatus("Upcoming");
    setNotes("");
    setShowAdd((prev) => {
      const next = editingId ? true : !prev;
      if (next && !startDate) {
        setStartDate(manilaDateDaysFromNow(0));
        setEndDate(manilaDateDaysFromNow(2));
      }
      return next;
    });
  };

  const openEditPromo = (promo: DashboardWorkspaceData["promotions"][number]) => {
    setEditingId(promo.id);
    setEventName(promo.eventName);
    setStartDate(promo.startDate);
    setEndDate(promo.endDate);
    setSurgeMultiplier(String(promo.surgeMultiplier));
    setTargetProductId(promo.targetProductId ?? "");
    setStatus(promo.status);
    setNotes(promo.notes ?? "");
    setShowAdd(true);
    setFeedback(null);
  };

  const canManage = ["Owner / Demand Planner", "Administrator"].includes(
    workspace.currentUser.role
  );
  const canApplyOverride =
    workspace.currentUser.role === "Owner / Demand Planner";

  const q = searchQuery.trim().toLowerCase();
  const filteredPromotions = workspace.promotions.filter((p) => {
    if (!q) return true;
    return (
      p.eventName.toLowerCase().includes(q) ||
      (p.notes ?? "").toLowerCase().includes(q) ||
      (p.targetProductName ?? "all products").toLowerCase().includes(q)
    );
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertPromotionAction({
        id: editingId ?? undefined,
        eventName,
        startDate,
        endDate,
        surgeMultiplier: Number(surgeMultiplier),
        targetProductId: targetProductId || null,
        status,
        notes,
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Failed to save promotion.");
        return;
      }
      setShowAdd(false);
      setEditingId(null);
      setEventName("");
      setNotes("");
      setFeedback(editingId ? "Promotion updated." : "Promotion calendar event saved.");
      router.refresh();
    });
  };

  const handleDeletePromo = (id: string, name: string) => {
    if (!window.confirm(`Delete promotion "${name}"?`)) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await deletePromotionAction(id);
      setFeedback(res.ok ? "Promotion deleted." : res.error ?? "Delete failed.");
      router.refresh();
    });
  };

  const handleApplyToForecast = (promoId: string | null) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await applyForecastOverrideAction(promoId);
      setFeedback(
        res.ok
          ? promoId
            ? "Promotional surge multiplier applied to demand forecast."
            : "Demand forecast reset to baseline (1.00x)."
          : res.error ?? "Update failed."
      );
      router.refresh();
    });
  };

  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="17" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            Events &amp; Promos
          </h2>
          <span className="module-header-subtitle">
            School events, holidays, and forecast multipliers
          </span>
        </div>

        <div className="module-header-actions" style={{ flexWrap: "wrap" }}>
          <input
            type="search"
            className="module-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search events..."
            aria-label="Search promotions"
            style={{ width: "170px" }}
          />
          {canApplyOverride && workspace.activePromoId && (
            <button
              type="button"
              className="btn-cancel"
              disabled={isPending}
              onClick={() => handleApplyToForecast(null)}
            >
              Reset Baseline (1.00x)
            </button>
          )}
          {canManage && (
            <button
              type="button"
              className="mode-toggle-btn"
              onClick={toggleAddForm}
            >
              {showAdd && !editingId ? "Cancel" : "+ Add Event"}
            </button>
          )}
        </div>
      </div>

      <div className="module-content-body module-list-stack">
        {feedback && <div className="inline-feedback-banner">{feedback}</div>}

        {showAdd && (
          <form onSubmit={handleSave} className="inline-crud-card">
            <div className="inline-crud-grid">
              <div className="auth-field"><label htmlFor="pr-name">Event Name</label><input id="pr-name" value={eventName} onChange={(e) => setEventName(e.target.value)} required /></div>
              <div className="auth-field"><label htmlFor="pr-start">Start Date</label><input id="pr-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required /></div>
              <div className="auth-field"><label htmlFor="pr-end">End Date</label><input id="pr-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required /></div>
              <div className="auth-field"><label htmlFor="pr-mult">Multiplier (0.5 - 5.0)</label><input id="pr-mult" type="number" min={0.5} max={5} step="0.05" value={surgeMultiplier} onChange={(e) => setSurgeMultiplier(e.target.value)} required /></div>
              <div className="auth-field">
                <label htmlFor="pr-prod">Target Product</label>
                <select id="pr-prod" value={targetProductId} onChange={(e) => setTargetProductId(e.target.value)}>
                  <option value="">All Products</option>
                  {workspace.products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="auth-field">
                <label htmlFor="pr-stat">Status</label>
                <select id="pr-stat" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="Draft">Draft</option>
                  <option value="Upcoming">Upcoming</option>
                  <option value="Active">Active</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
              <div className="auth-field"><label htmlFor="pr-note">Planner Notes</label><input id="pr-note" value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
            </div>
            <div className="inline-crud-actions">
              {editingId && (
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => {
                    setEditingId(null);
                    setShowAdd(false);
                  }}
                >
                  Cancel Edit
                </button>
              )}
              <button type="submit" className="modal-primary-btn" disabled={isPending}>
                {editingId ? "Update Promotion" : "Save Promotion"}
              </button>
            </div>
          </form>
        )}

        {filteredPromotions.map((promo) => {
          const isApplied = workspace.activePromoId === promo.id;
          return (
            <div key={promo.id} className="module-item-card">
              <div className="module-item-info">
                <div className="module-item-title-row">
                  <h3 className="module-item-title">{promo.eventName}</h3>
                  <span
                    className={`status-pill ${
                      isApplied
                        ? "status-instock"
                        : promo.status === "Active"
                        ? "status-active"
                        : "status-reorder"
                    }`}
                  >
                    {isApplied ? "Applied to Forecast" : promo.status}
                  </span>
                </div>
                <p className="module-item-desc">{promo.notes ?? "Manual demand planner override"}</p>
                <div className="module-item-target">
                  Scope: {promo.targetProductName ?? "All Dessert Products"} &bull; {promo.startDate} to {promo.endDate}
                </div>
              </div>

              <div className="module-item-stats">
                <div className="pricing-metric-label">Surge Multiplier</div>
                <div className="module-item-surge-val">{promo.surgeMultiplier.toFixed(2)}x</div>
                {(canManage || canApplyOverride) && (
                  <div className="row-actions-wrap" style={{ marginTop: "6px", justifyContent: "flex-end" }}>
                    {canApplyOverride && !isApplied && promo.status !== "Archived" && (
                      <button
                        type="button"
                        disabled={isPending}
                        className="mini-action-btn is-berry"
                        onClick={() => handleApplyToForecast(promo.id)}
                      >
                        Apply
                      </button>
                    )}
                    {canManage && (
                      <>
                        <button
                          type="button"
                          disabled={isPending}
                          className="mini-action-btn"
                          onClick={() => openEditPromo(promo)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          className="mini-action-btn"
                          onClick={() => handleDeletePromo(promo.id, promo.eventName)}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
