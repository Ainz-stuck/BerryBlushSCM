"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DashboardWorkspaceData } from "@/types";
import { upsertSupplierAction } from "@/app/actions/scm";

interface SuppliersViewProps {
  workspace: DashboardWorkspaceData;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({ workspace }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showAdd, setShowAdd] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [vendorName, setVendorName] = useState("");
  const [category, setCategory] = useState("Dairy & Creams");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [leadTimeDays, setLeadTimeDays] = useState("2");
  const [minimumOrderQty, setMinimumOrderQty] = useState("10");
  const [unit, setUnit] = useState("kg");
  const [status, setStatus] = useState("Active");

  const canManage = [
    "Purchasing Staff",
    "Owner / Demand Planner",
    "Administrator",
  ].includes(workspace.currentUser.role);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertSupplierAction({
        vendorName,
        category,
        contactPerson,
        email,
        phone,
        leadTimeDays: Number(leadTimeDays),
        minimumOrderQty: Number(minimumOrderQty),
        unit,
        status,
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Failed to add supplier.");
        return;
      }
      setShowAdd(false);
      setVendorName("");
      setContactPerson("");
      setEmail("");
      setPhone("");
      setFeedback("Supplier saved to directory.");
      router.refresh();
    });
  };

  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1.5" y="4" width="14" height="12" rx="1.5" />
              <polygon points="15.5 8 19.5 8 22.5 11 22.5 16 15.5 16 15.5 8" />
              <circle cx="5.5" cy="18.5" r="2" />
              <circle cx="18.5" cy="18.5" r="2" />
            </svg>
            Suppliers &amp; Lead Times
          </h2>
          <span className="module-header-subtitle">
            Verified vendor directory, delivery lead times (days), and MOQs for replenishment scheduling
          </span>
        </div>

        {canManage && (
          <button
            type="button"
            className="mode-toggle-btn"
            onClick={() => setShowAdd((prev) => !prev)}
          >
            {showAdd ? "Cancel" : "+ New Supplier"}
          </button>
        )}
      </div>

      {(feedback || showAdd) && (
        <div className="module-content-body module-list-stack" style={{ borderBottom: "1px solid var(--border-hairline)", borderRadius: 0 }}>
          {feedback && <div className="inline-feedback-banner">{feedback}</div>}
          {showAdd && (
            <form onSubmit={handleSave} className="inline-crud-card">
              <div className="inline-crud-grid">
                <div className="auth-field"><label htmlFor="s-name">Vendor Name</label><input id="s-name" value={vendorName} onChange={(e) => setVendorName(e.target.value)} required /></div>
                <div className="auth-field">
                  <label htmlFor="s-cat">Category</label>
                  <select id="s-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="Dairy & Creams">Dairy &amp; Creams</option>
                    <option value="Bakery Ingredients">Bakery Ingredients</option>
                    <option value="Fruit & Compotes">Fruit &amp; Compotes</option>
                    <option value="Cup Packaging">Cup Packaging</option>
                  </select>
                </div>
                <div className="auth-field"><label htmlFor="s-contact">Contact Person</label><input id="s-contact" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} required /></div>
                <div className="auth-field"><label htmlFor="s-email">Email</label><input id="s-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
                <div className="auth-field"><label htmlFor="s-phone">Phone</label><input id="s-phone" value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
                <div className="auth-field"><label htmlFor="s-lead">Lead Time (Days)</label><input id="s-lead" type="number" min={0} value={leadTimeDays} onChange={(e) => setLeadTimeDays(e.target.value)} required /></div>
                <div className="auth-field"><label htmlFor="s-moq">Min Order Qty</label><input id="s-moq" type="number" min={0} step="0.01" value={minimumOrderQty} onChange={(e) => setMinimumOrderQty(e.target.value)} required /></div>
                <div className="auth-field"><label htmlFor="s-unit">MOQ Unit</label><input id="s-unit" value={unit} onChange={(e) => setUnit(e.target.value)} required /></div>
                <div className="auth-field">
                  <label htmlFor="s-stat">Status</label>
                  <select id="s-stat" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="Preferred">Preferred</option>
                    <option value="Active">Active</option>
                    <option value="Backup">Backup</option>
                  </select>
                </div>
              </div>
              <div className="inline-crud-actions">
                <button type="submit" className="modal-primary-btn" disabled={isPending}>Save Supplier</button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="suppliers-grid">
        {workspace.suppliers.map((sup) => (
          <div key={sup.id} className="supplier-card">
            <div className="supplier-card-header">
              <div>
                <h3 className="supplier-name">{sup.vendorName}</h3>
                <span style={{ fontSize: "11.5px", color: "var(--color-berry-deep)", fontWeight: 600 }}>
                  {sup.category}
                </span>
              </div>
              <span className={`status-pill ${sup.status === "Preferred" ? "status-instock" : "status-preferred"}`}>
                {sup.status}
              </span>
            </div>

            <div className="supplier-specs-grid">
              <div>
                <span className="pricing-metric-label">Lead Time</span>
                <div className="pricing-metric-val">
                  {sup.leadTimeDays} {sup.leadTimeDays === 1 ? "Day" : "Days"}
                </div>
              </div>
              <div>
                <span className="pricing-metric-label">Min Order</span>
                <div className="pricing-metric-val" style={{ color: "var(--ink-primary)" }}>
                  {sup.minimumOrderQty} {sup.unit}
                </div>
              </div>
              <div>
                <span className="pricing-metric-label">Reliability</span>
                <div className="pricing-metric-val" style={{ color: "var(--semantic-emerald)" }}>
                  {sup.reliabilityScore}%
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "3px", fontSize: "12px", color: "var(--ink-secondary)", borderTop: "1px dashed var(--border-hairline)", paddingTop: "10px" }}>
              <div><strong>Contact:</strong> {sup.contactPerson}</div>
              <div><strong>Email / Phone:</strong> {sup.email} &bull; {sup.phone}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
