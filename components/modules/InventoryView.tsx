"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DashboardWorkspaceData } from "@/types";
import {
  adjustMaterialStockAction,
  deleteMaterialAction,
  upsertMaterialAction,
} from "@/app/actions/scm";
import { formatManilaDateTime } from "@/lib/dates";

interface InventoryViewProps {
  workspace: DashboardWorkspaceData;
}

export const InventoryView: React.FC<InventoryViewProps> = ({ workspace }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filterCategory, setFilterCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"levels" | "history">("levels");
  const [panelMode, setPanelMode] = useState<"none" | "material" | "adjust">("none");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Material Form State
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Ingredients");
  const [unit, setUnit] = useState("kg");
  const [onHandQty, setOnHandQty] = useState("10");
  const [reorderPoint, setReorderPoint] = useState("5");
  const [maxCapacity, setMaxCapacity] = useState("50");
  const [unitCost, setUnitCost] = useState("180");
  const [supplierId, setSupplierId] = useState<string>("");
  const [shelfLifeDays, setShelfLifeDays] = useState<string>("");
  const [batchNumber, setBatchNumber] = useState<string>("");
  const [isSlowMoving, setIsSlowMoving] = useState<boolean>(false);

  // Adjustment Form State
  const [adjMatId, setAdjMatId] = useState(workspace.materials[0]?.id ?? "");
  const [adjType, setAdjType] = useState<"ADJUSTMENT" | "SPOILAGE">("ADJUSTMENT");
  const [adjDelta, setAdjDelta] = useState("5");
  const [adjNote, setAdjNote] = useState("");

  const canEdit = [
    "Inventory Staff",
    "Owner / Demand Planner",
    "Administrator",
  ].includes(workspace.currentUser.role);

  const q = searchQuery.trim().toLowerCase();
  const filteredItems = workspace.materials.filter((i) => {
    if (filterCategory !== "All" && i.category !== filterCategory) return false;
    if (!q) return true;
    return (
      i.name.toLowerCase().includes(q) ||
      i.sku.toLowerCase().includes(q) ||
      (i.supplierName ?? "").toLowerCase().includes(q)
    );
  });

  const openNewMaterial = () => {
    setEditingId(null);
    setSku("");
    setName("");
    setCategory("Ingredients");
    setUnit("kg");
    setOnHandQty("10");
    setReorderPoint("5");
    setMaxCapacity("50");
    setUnitCost("180");
    setSupplierId("");
    setShelfLifeDays("");
    setBatchNumber("");
    setIsSlowMoving(false);
    setPanelMode((m) => (m === "material" && !editingId ? "none" : "material"));
  };

  const openEditMaterial = (item: DashboardWorkspaceData["materials"][number]) => {
    setEditingId(item.id);
    setSku(item.sku);
    setName(item.name);
    setCategory(item.category);
    setUnit(item.unit);
    setOnHandQty(String(item.onHandQty));
    setReorderPoint(String(item.reorderPoint));
    setMaxCapacity(String(item.maxCapacity));
    setUnitCost(String(item.unitCost));
    setSupplierId(item.supplierId ?? "");
    setShelfLifeDays(item.shelfLifeDays ? String(item.shelfLifeDays) : "");
    setBatchNumber(item.batchNumber ?? "");
    setIsSlowMoving(item.isSlowMoving);
    setPanelMode("material");
    setFeedback(null);
  };

  const handleSaveMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await upsertMaterialAction({
        id: editingId ?? undefined,
        sku,
        name,
        category,
        unit,
        onHandQty: editingId ? undefined : Number(onHandQty),
        reorderPoint: Number(reorderPoint),
        maxCapacity: Number(maxCapacity),
        unitCost: Number(unitCost),
        supplierId: supplierId || null,
        shelfLifeDays: shelfLifeDays.trim() === "" ? null : Number(shelfLifeDays),
        batchNumber,
        isSlowMoving,
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Failed to save material.");
        return;
      }
      setPanelMode("none");
      setEditingId(null);
      setSku("");
      setName("");
      setFeedback(editingId ? "Material updated." : "Material saved to PostgreSQL.");
      router.refresh();
    });
  };

  const activeAdjMatId = workspace.materials.some((m) => m.id === adjMatId)
    ? adjMatId
    : workspace.materials[0]?.id ?? "";

  const handleAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await adjustMaterialStockAction({
        materialId: activeAdjMatId,
        qtyDelta: Number(adjDelta),
        movementType: adjType,
        note: adjNote,
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Adjustment failed.");
        return;
      }
      setPanelMode("none");
      setAdjNote("");
      setFeedback("Atomic stock movement recorded.");
      router.refresh();
    });
  };

  const handleDelete = (id: string, materialName: string) => {
    if (
      !window.confirm(
        `Delete ${materialName}? Materials with audit or recipe history cannot be deleted.`
      )
    ) {
      return;
    }
    setFeedback(null);
    startTransition(async () => {
      const res = await deleteMaterialAction(id);
      setFeedback(res.ok ? "Material deleted." : res.error ?? "Delete blocked.");
      router.refresh();
    });
  };

  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <path d="m7.5 4.27 9 5.15" />
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
              <path d="m3.3 7 8.7 5 8.7-5" />
              <path d="M12 22V12" />
            </svg>
            Inventory
          </h2>
          <span className="module-header-subtitle">
            Track on-hand stock, reserved ingredients, and adjustment history
          </span>
        </div>

        <div className="module-header-actions" style={{ flexWrap: "wrap" }}>
          <input
            type="search"
            className="module-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search SKU or material..."
            aria-label="Search inventory materials"
            style={{ width: "180px" }}
          />
          <select
            id="inventory-category-filter"
            name="inventoryCategoryFilter"
            className="module-search-input"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            style={{ width: "160px" }}
            aria-label="Filter inventory by product category"
          >
            <option value="All">All Categories</option>
            <option value="Ingredients">Ingredients</option>
            <option value="Packaging">Packaging</option>
            <option value="Finished Goods">Finished Goods</option>
          </select>

          {canEdit && (
            <>
              <button
                type="button"
                className="btn-cancel"
                onClick={() =>
                  setPanelMode((m) => (m === "adjust" ? "none" : "adjust"))
                }
              >
                {panelMode === "adjust" ? "Close Log Form" : "Log Adjustment / Spoilage"}
              </button>
              <button
                type="button"
                className="mode-toggle-btn"
                onClick={openNewMaterial}
              >
                {panelMode === "material" && !editingId ? "Cancel" : "+ New Material"}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="module-content-body module-list-stack">
        <div className="minimal-tabs" role="tablist" aria-label="Inventory views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "levels"}
            className={`minimal-tab-btn ${activeTab === "levels" ? "active" : ""}`}
            onClick={() => setActiveTab("levels")}
          >
            Stock Levels
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "history"}
            className={`minimal-tab-btn ${activeTab === "history" ? "active" : ""}`}
            onClick={() => setActiveTab("history")}
          >
            Stock History
          </button>
        </div>

        {feedback && <div className="inline-feedback-banner">{feedback}</div>}

        {panelMode === "material" && (
          <form onSubmit={handleSaveMaterial} className="inline-crud-card">
            <div className="inline-crud-grid">
              <div className="auth-field">
                <label htmlFor="mat-sku">SKU</label>
                <input id="mat-sku" value={sku} onChange={(e) => setSku(e.target.value)} required placeholder="RM-SYRUP-08" />
              </div>
              <div className="auth-field">
                <label htmlFor="mat-name">Material Name</label>
                <input id="mat-name" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="auth-field">
                <label htmlFor="mat-cat">Category</label>
                <select id="mat-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="Ingredients">Ingredients</option>
                  <option value="Packaging">Packaging</option>
                  <option value="Finished Goods">Finished Goods</option>
                </select>
              </div>
              <div className="auth-field">
                <label htmlFor="mat-unit">Unit</label>
                <input id="mat-unit" value={unit} onChange={(e) => setUnit(e.target.value)} required />
              </div>
              {!editingId && (
                <div className="auth-field">
                  <label htmlFor="mat-onhand">Initial Stock</label>
                  <input id="mat-onhand" type="number" min={0} step="0.01" value={onHandQty} onChange={(e) => setOnHandQty(e.target.value)} required />
                </div>
              )}
              <div className="auth-field">
                <label htmlFor="mat-reorder">Reorder Pt</label>
                <input id="mat-reorder" type="number" min={0} step="0.01" value={reorderPoint} onChange={(e) => setReorderPoint(e.target.value)} required />
              </div>
              <div className="auth-field">
                <label htmlFor="mat-max">Max Capacity</label>
                <input id="mat-max" type="number" min={0.1} step="0.01" value={maxCapacity} onChange={(e) => setMaxCapacity(e.target.value)} required />
              </div>
              <div className="auth-field">
                <label htmlFor="mat-cost">Unit Cost (&#8369;)</label>
                <input id="mat-cost" type="number" min={0} step="0.01" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} required />
              </div>
              <div className="auth-field">
                <label htmlFor="mat-sup">Supplier</label>
                <select id="mat-sup" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                  <option value="">Unassigned</option>
                  {workspace.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.vendorName}</option>
                  ))}
                </select>
              </div>
              <div className="auth-field">
                <label htmlFor="mat-shelf">Shelf Life (Days)</label>
                <input
                  id="mat-shelf"
                  type="number"
                  min={1}
                  step={1}
                  value={shelfLifeDays}
                  onChange={(e) => setShelfLifeDays(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div className="auth-field">
                <label htmlFor="mat-batch">Batch Lot #</label>
                <input
                  id="mat-batch"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                  placeholder="LOT-..."
                />
              </div>
              <div className="auth-field">
                <label htmlFor="mat-slow">Velocity Flag</label>
                <select
                  id="mat-slow"
                  value={isSlowMoving ? "slow" : "normal"}
                  onChange={(e) => setIsSlowMoving(e.target.value === "slow")}
                >
                  <option value="normal">Standard Turnover</option>
                  <option value="slow">Slow-Moving / Spoilage Risk</option>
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
                    setPanelMode("none");
                  }}
                >
                  Cancel Edit
                </button>
              )}
              <button type="submit" className="modal-primary-btn" disabled={isPending}>
                {isPending ? "Saving..." : editingId ? "Update Material" : "Save Material"}
              </button>
            </div>
          </form>
        )}

        {panelMode === "adjust" && (
          <form onSubmit={handleAdjust} className="inline-crud-card">
            <div className="inline-crud-grid">
              <div className="auth-field">
                <label htmlFor="adj-mat">Material</label>
                <select id="adj-mat" value={activeAdjMatId} onChange={(e) => setAdjMatId(e.target.value)} required>
                  {workspace.materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (Avail: {m.availableQty} {m.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div className="auth-field">
                <label htmlFor="adj-type">Movement Type</label>
                <select id="adj-type" value={adjType} onChange={(e) => setAdjType(e.target.value as "ADJUSTMENT" | "SPOILAGE")}>
                  <option value="ADJUSTMENT">Manual Stock Adjustment (+ / -)</option>
                  <option value="SPOILAGE">Expired / Spoilage Deduction</option>
                </select>
              </div>
              <div className="auth-field">
                <label htmlFor="adj-qty">Quantity Delta</label>
                <input id="adj-qty" type="number" step="0.001" value={adjDelta} onChange={(e) => setAdjDelta(e.target.value)} required />
              </div>
              <div className="auth-field">
                <label htmlFor="adj-note">Reason / Audit Note</label>
                <input id="adj-note" value={adjNote} onChange={(e) => setAdjNote(e.target.value)} required placeholder="Physical count variance or 72h expiry" />
              </div>
            </div>
            <div className="inline-crud-actions">
              <button type="submit" className="modal-primary-btn" disabled={isPending}>
                {isPending ? "Recording..." : "Record Movement"}
              </button>
            </div>
          </form>
        )}

        {activeTab === "levels" && (
          <div className="forecast-table-card">
            <div className="table-wrapper">
              <table className="forecast-table" aria-label="Inventory Stock Levels">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Material</th>
                  <th>Category</th>
                  <th className="col-metric">On-Hand</th>
                  <th className="col-metric">Reserved</th>
                  <th className="col-metric">Available</th>
                  <th>Status</th>
                  {canEdit && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const statusClass =
                    item.status === "Critical"
                      ? "status-critical"
                      : item.status === "Reorder Soon"
                      ? "status-reorder"
                      : "status-instock";
                  return (
                    <tr key={item.id}>
                      <td className="tabular-figure" style={{ fontWeight: 700 }}>{item.sku}</td>
                      <td>
                        <strong>{item.name}</strong>
                        <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                          Reorder at {item.reorderPoint} {item.unit}
                          {item.shelfLifeDays ? ` · ${item.shelfLifeDays}d shelf life` : ""}
                        </div>
                      </td>
                      <td><span className="editorial-tag-pill">{item.category}</span></td>
                      <td className="metric-cell-value tabular-figure">{item.onHandQty} {item.unit}</td>
                      <td className="metric-cell-value tabular-figure">{item.reservedQty} {item.unit}</td>
                      <td className="metric-cell-value tabular-figure" style={{ fontWeight: 700 }}>
                        {item.availableQty} {item.unit}
                      </td>
                      <td><span className={`status-pill ${statusClass}`}>{item.status}</span></td>
                      {canEdit && (
                        <td>
                          <div className="row-actions-wrap">
                            <button
                              type="button"
                              className="mini-action-btn"
                              disabled={isPending}
                              onClick={() => openEditMaterial(item)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="mini-action-btn"
                              disabled={isPending}
                              onClick={() => handleDelete(item.id, item.name)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>
        )}

        {activeTab === "history" && (
          <div className="forecast-table-card">
            <div className="panel-header-bar">
              <div className="panel-header-titles">
                <h3 className="panel-title" style={{ fontSize: "16px" }}>Stock History</h3>
                <span className="panel-subtitle">Recorded stock additions, deductions, and spoilage</span>
              </div>
            </div>
            <div className="table-wrapper">
              <table className="forecast-table" aria-label="Stock Movements Ledger">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Material</th>
                    <th>Type</th>
                    <th className="col-metric">Delta</th>
                    <th className="col-metric">On-Hand After</th>
                    <th>Audit Note</th>
                  </tr>
                </thead>
                <tbody>
                  {workspace.stockMovements.slice(0, 12).map((sm) => (
                    <tr key={sm.id}>
                      <td style={{ fontSize: "11.5px" }}>{formatManilaDateTime(sm.createdAt)}</td>
                      <td><strong>{sm.materialName}</strong></td>
                      <td><span className="editorial-tag-pill">{sm.movementType}</span></td>
                      <td className="metric-cell-value tabular-figure">
                        {sm.qtyDelta > 0 ? `+${sm.qtyDelta}` : sm.qtyDelta} {sm.materialUnit}
                      </td>
                      <td className="metric-cell-value tabular-figure">{sm.onHandAfter} {sm.materialUnit}</td>
                      <td style={{ fontSize: "12px", color: "var(--ink-secondary)" }}>{sm.note ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
