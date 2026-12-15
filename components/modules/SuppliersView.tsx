"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DashboardWorkspaceData } from "@/types";
import {
  deleteSupplierAction,
  upsertSupplierAction,
} from "@/app/actions/scm";

interface SuppliersViewProps {
  workspace: DashboardWorkspaceData;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({ workspace }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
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

  const q = searchQuery.trim().toLowerCase();
  const filteredSuppliers = workspace.suppliers.filter((s) => {
    if (!q) return true;
    return (
      s.vendorName.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      s.contactPerson.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  });

  const openNewSupplier = () => {
    setEditingId(null);
    setVendorName("");
    setCategory("Dairy & Creams");
    setContactPerson("");
    setEmail("");
    setPhone("");
    setLeadTimeDays("2");
    setMinimumOrderQty("10");
    setUnit("kg");
    setStatus("Active");
    setShowAdd((prev) => (prev && !editingId ? false : true));
  };

  const openEditSupplier = (sup: DashboardWorkspaceData["suppliers"][number]) => {
    setEditingId(sup.id);
    setVendorName(sup.vendorName);
    setCategory(sup.category);
    setContactPerson(sup.contactPerson);
    setEmail(sup.email);
    setPhone(sup.phone);
    setLeadTimeDays(String(sup.leadTimeDays));
    setMinimumOrderQty(String(sup.minimumOrderQty));
    setUnit(sup.unit);
    setStatus(sup.status);
    setShowAdd(true);
    setFeedback(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertSupplierAction({
        id: editingId ?? undefined,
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
        setFeedback(res.error ?? "Failed to save supplier.");
        return;
      }
      setShowAdd(false);
      setEditingId(null);
      setVendorName("");
      setContactPerson("");
      setEmail("");
      setPhone("");
      setFeedback(editingId ? "Supplier updated." : "Supplier saved to directory.");
      router.refresh();
    });
  };

  const handleDelete = (id: string, name: string) => {
    if (!window.confirm(`Delete supplier ${name}? Suppliers linked to POs cannot be removed.`)) {
      return;
    }
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteSupplierAction(id);
      setFeedback(res.ok ? "Supplier deleted." : res.error ?? "Delete blocked.");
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
            {workspace.purchaseOrders.length >= 100 ? " · PO counts reflect latest 100 POs" : ""}
          </span>
        </div>

        <div className="module-header-actions" style={{ flexWrap: "wrap" }}>
          <input
            type="search"
            className="module-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search vendor or contact..."
            aria-label="Search suppliers"
            style={{ width: "185px" }}
          />
          {canManage && (
            <button
              type="button"
              className="mode-toggle-btn"
              onClick={openNewSupplier}
            >
              {showAdd && !editingId ? "Cancel" : "+ New Supplier"}
            </button>
          )}
        </div>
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
                  {editingId ? "Update Supplier" : "Save Supplier"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="suppliers-grid">
        {filteredSuppliers.map((sup) => {
          const vendorPos = workspace.purchaseOrders.filter((po) => po.supplierId === sup.id);
          const completedVendorPos = vendorPos.filter((po) => po.status === "Completed").length;
          return (
          <div key={sup.id} className="supplier-card">
            <div className="supplier-card-header">
              <div>
                <h3 className="supplier-name">{sup.vendorName}</h3>
                <span style={{ fontSize: "11.5px", color: "var(--color-berry-deep)", fontWeight: 600 }}>
                  {sup.category}
                </span>
              </div>
              <div className="row-actions-wrap">
                <span className={`status-pill ${sup.status === "Preferred" ? "status-instock" : "status-preferred"}`}>
                  {sup.status}
                </span>
                {canManage && (
                  <>
                    <button
                      type="button"
                      className="mini-action-btn"
                      disabled={isPending}
                      onClick={() => openEditSupplier(sup)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="mini-action-btn"
                      disabled={isPending}
                      onClick={() => handleDelete(sup.id, sup.vendorName)}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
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
                <span className="pricing-metric-label">PO Fulfillment</span>
                <div className="pricing-metric-val" style={{ color: "var(--semantic-emerald)" }}>
                  {vendorPos.length > 0 ? `${completedVendorPos}/${vendorPos.length} POs` : "No POs Yet"}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "3px", fontSize: "12px", color: "var(--ink-secondary)", borderTop: "1px dashed var(--border-hairline)", paddingTop: "10px" }}>
              <div><strong>Contact:</strong> {sup.contactPerson}</div>
              <div><strong>Email / Phone:</strong> {sup.email} &bull; {sup.phone}</div>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
};
