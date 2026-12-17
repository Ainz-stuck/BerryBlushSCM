"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DashboardWorkspaceData, PurchaseOrderRecord } from "@/types";
import {
  approvePurchaseOrderAction,
  cancelPurchaseOrderAction,
  createPurchaseOrderAction,
  receivePurchaseOrderAction,
  supplierAcknowledgePoAction,
} from "@/app/actions/scm";
import { manilaDateDaysFromNow } from "@/lib/dates";

interface PurchaseOrdersViewProps {
  workspace: DashboardWorkspaceData;
}

export const PurchaseOrdersView: React.FC<PurchaseOrdersViewProps> = ({
  workspace,
}) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showCreate, setShowCreate] = useState(false);

  const [supplierId, setSupplierId] = useState(workspace.suppliers[0]?.id ?? "");
  const [poLines, setPoLines] = useState<{ materialId: string; orderedQty: string }[]>([
    { materialId: workspace.materials[0]?.id ?? "", orderedQty: "20" },
  ]);
  const [expectedDelivery, setExpectedDelivery] = useState("");
  const [notes, setNotes] = useState("");

  // Dispatch dialog state (Supplier / Purchasing ETA + Note)
  const [dispatchingPo, setDispatchingPo] = useState<PurchaseOrderRecord | null>(null);
  const [dispatchEta, setDispatchEta] = useState("");
  const [dispatchNote, setDispatchNote] = useState("");

  const toggleCreatePo = () => {
    setShowCreate((prev) => {
      const next = !prev;
      if (next && !expectedDelivery) {
        setExpectedDelivery(manilaDateDaysFromNow(2));
      }
      return next;
    });
  };

  // Partial receipt state
  const [receivingPo, setReceivingPo] = useState<PurchaseOrderRecord | null>(null);
  const [receiveInputs, setReceiveInputs] = useState<Record<string, string>>({});

  const role = workspace.currentUser.role;
  const canManagePos = [
    "Purchasing Staff",
    "Owner / Demand Planner",
    "Administrator",
  ].includes(role);
  const canApprovePos = ["Owner / Demand Planner", "Administrator"].includes(role);
  const canReceive = [
    "Purchasing Staff",
    "Inventory Staff",
    "Owner / Demand Planner",
    "Administrator",
  ].includes(role);
  const canAcknowledgeDispatch = canManagePos || role === "Supplier";

  const advisories = workspace.materialGaps.filter((g) => g.shortageQty > 0);
  const pendingPoByMaterial = new Map<string, string>();
  for (const po of workspace.purchaseOrders) {
    if (po.status !== "Pending Approval") continue;
    for (const item of po.items) {
      if (!pendingPoByMaterial.has(item.materialId)) {
        pendingPoByMaterial.set(item.materialId, po.poNumber);
      }
    }
  }

  const q = searchQuery.trim().toLowerCase();
  const filteredPos = workspace.purchaseOrders.filter((po) => {
    if (statusFilter !== "All" && po.status !== statusFilter) return false;
    if (!q) return true;
    return (
      po.poNumber.toLowerCase().includes(q) ||
      po.vendorName.toLowerCase().includes(q) ||
      po.items.some((i) => i.materialName.toLowerCase().includes(q))
    );
  });

  const activeSupplierId = workspace.suppliers.some((s) => s.id === supplierId)
    ? supplierId
    : workspace.suppliers[0]?.id ?? "";
  const resolveMatId = (id: string) =>
    workspace.materials.some((m) => m.id === id)
      ? id
      : workspace.materials[0]?.id ?? "";

  const handleCreatePo = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createPurchaseOrderAction({
        supplierId: activeSupplierId,
        expectedDelivery,
        notes,
        items: poLines.map((line) => ({
          materialId: resolveMatId(line.materialId),
          orderedQty: Number(line.orderedQty),
        })),
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Failed to create PO.");
        return;
      }
      setShowCreate(false);
      setNotes("");
      setPoLines([{ materialId: workspace.materials[0]?.id ?? "", orderedQty: "20" }]);
      setFeedback(`Purchase order ${res.data?.poNumber ?? ""} created.`);
      router.refresh();
    });
  };

  const openDispatchPanel = (po: PurchaseOrderRecord) => {
    setDispatchingPo(po);
    setDispatchEta(po.expectedDelivery ?? manilaDateDaysFromNow(2));
    setDispatchNote(po.notes ?? "");
    setFeedback(null);
  };

  const handleSubmitDispatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchingPo) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await supplierAcknowledgePoAction({
        poId: dispatchingPo.id,
        expectedDelivery: dispatchEta,
        note: dispatchNote,
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Dispatch confirmation failed.");
        return;
      }
      setFeedback(`${dispatchingPo.poNumber} marked Dispatched.`);
      setDispatchingPo(null);
      router.refresh();
    });
  };

  const handleAdvisoryPo = (gap: (typeof advisories)[number]) => {
    if (!gap.supplierId) {
      setFeedback(`Assign a supplier to ${gap.materialName} first.`);
      return;
    }
    setFeedback(null);

    startTransition(async () => {
      const eta = manilaDateDaysFromNow(
        Math.max(1, gap.supplierLeadTimeDays ?? 2)
      );
      const res = await createPurchaseOrderAction({
        supplierId: gap.supplierId!,
        expectedDelivery: eta,
        notes: `Advisory replenishment for forecast shortage (${gap.shortageQty} ${gap.unit})`,
        items: [{ materialId: gap.materialId, orderedQty: gap.advisoryOrderQty }],
      });
      setFeedback(
        res.ok
          ? `Advisory PO ${res.data?.poNumber ?? ""} generated for ${gap.materialName}.`
          : res.error ?? "Failed to generate advisory PO."
      );
      router.refresh();
    });
  };

  const openReceiveModal = (po: PurchaseOrderRecord) => {
    const defaults: Record<string, string> = {};
    for (const item of po.items) {
      const remaining = Math.max(0, Number((item.orderedQty - item.receivedQty).toFixed(3)));
      defaults[item.materialId] = String(remaining);
    }
    setReceiveInputs(defaults);
    setReceivingPo(po);
  };

  const handleSubmitReceive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivingPo) return;
    setFeedback(null);
    const payloadItems = receivingPo.items.map((item) => ({
      materialId: item.materialId,
      receiveQty: Number(receiveInputs[item.materialId] ?? 0),
    }));

    startTransition(async () => {
      const res = await receivePurchaseOrderAction({
        poId: receivingPo.id,
        items: payloadItems,
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Receiving failed.");
        return;
      }
      setReceivingPo(null);
      setFeedback(`Delivery recorded — PO status is now ${res.data?.status ?? "updated"}.`);
      router.refresh();
    });
  };

  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            Purchase Orders
          </h2>
          <span className="module-header-subtitle">
            {role === "Supplier"
              ? "Assigned replenishment orders and dispatch updates"
              : "Order shortage replenishment and log deliveries"}
          </span>
        </div>

        <div className="module-header-actions" style={{ flexWrap: "wrap" }}>
          <input
            type="search"
            className="module-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search PO or vendor..."
            aria-label="Search purchase orders"
            style={{ width: "175px" }}
          />
          <select
            className="module-search-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter purchase orders by status"
            style={{ width: "155px" }}
          >
            <option value="All">All Statuses</option>
            <option value="Pending Approval">Pending Approval</option>
            <option value="Approved">Approved</option>
            <option value="Dispatched">Dispatched</option>
            <option value="Partially Received">Partially Received</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          {canManagePos && (
            <button
              type="button"
              className="mode-toggle-btn"
              onClick={toggleCreatePo}
            >
              {showCreate ? "Cancel" : "+ Create PO"}
            </button>
          )}
        </div>
      </div>

      <div className="module-content-body module-list-stack">
        {feedback && <div className="inline-feedback-banner">{feedback}</div>}

        {/* Advisory Replenishments from Forecast Gaps */}
        {canManagePos && advisories.length > 0 && (
          <div className="inline-crud-card">
            <div className="param-label-row" style={{ marginBottom: "8px" }}>
              <span className="param-title">Advisory Replenishments (max(0, Required &minus; Projected Available))</span>
              <span className="status-pill status-critical">
                {advisories.length} {advisories.length === 1 ? "Gap" : "Gaps"}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {advisories.map((gap) => {
                const pendingPoNumber = pendingPoByMaterial.get(gap.materialId);
                return (
                <div key={gap.materialId} className="param-value-box">
                  <div>
                    <strong>{gap.materialName}</strong> &mdash; Short {gap.shortageQty} {gap.unit}
                    <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                      Suggested PO: {gap.advisoryOrderQty} {gap.unit} ({gap.supplierName ?? "No Vendor"}
                      {gap.lateRisk ? " · Lead-time risk!" : ""})
                    </div>
                  </div>
                  {pendingPoNumber ? (
                    <span className="status-pill status-reorder">
                      Pending {pendingPoNumber}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="mini-action-btn is-berry"
                      disabled={isPending}
                      onClick={() => handleAdvisoryPo(gap)}
                    >
                      Generate PO
                    </button>
                  )}
                </div>
                );
              })}
            </div>
          </div>
        )}

        {showCreate && (
          <form onSubmit={handleCreatePo} className="inline-crud-card">
            <div className="inline-crud-grid">
              <div className="auth-field">
                <label htmlFor="po-sup">Supplier</label>
                <select id="po-sup" value={activeSupplierId} onChange={(e) => setSupplierId(e.target.value)} required>
                  {workspace.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.vendorName} ({s.leadTimeDays}d)</option>
                  ))}
                </select>
              </div>
              <div className="auth-field">
                <label htmlFor="po-eta">Expected Delivery</label>
                <input id="po-eta" type="date" value={expectedDelivery} onChange={(e) => setExpectedDelivery(e.target.value)} required />
              </div>
              <div className="auth-field">
                <label htmlFor="po-note">Notes</label>
                <input id="po-note" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery dock notes" />
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "10px" }}>
              {poLines.map((line, idx) => (
                <div key={idx} className="inline-crud-grid" style={{ alignItems: "end" }}>
                  <div className="auth-field">
                    <label htmlFor={`po-mat-${idx}`}>Material #{idx + 1}</label>
                    <select
                      id={`po-mat-${idx}`}
                      value={resolveMatId(line.materialId)}
                      onChange={(e) =>
                        setPoLines((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, materialId: e.target.value } : row))
                        )
                      }
                      required
                    >
                      {workspace.materials.map((m) => (
                        <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
                      ))}
                    </select>
                  </div>
                  <div className="auth-field">
                    <label htmlFor={`po-qty-${idx}`}>Order Quantity</label>
                    <input
                      id={`po-qty-${idx}`}
                      type="number"
                      min={0.01}
                      step="0.01"
                      value={line.orderedQty}
                      onChange={(e) =>
                        setPoLines((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, orderedQty: e.target.value } : row))
                        )
                      }
                      required
                    />
                  </div>
                  {poLines.length > 1 && (
                    <button
                      type="button"
                      className="mini-action-btn"
                      onClick={() => setPoLines((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="inline-crud-actions">
              <button
                type="button"
                className="btn-cancel"
                onClick={() =>
                  setPoLines((prev) => [
                    ...prev,
                    { materialId: workspace.materials[0]?.id ?? "", orderedQty: "10" },
                  ])
                }
              >
                + Add Material Line
              </button>
              <button type="submit" className="modal-primary-btn" disabled={isPending}>Submit PO</button>
            </div>
          </form>
        )}

        {dispatchingPo && (
          <form onSubmit={handleSubmitDispatch} className="inline-crud-card">
            <div className="param-label-row" style={{ marginBottom: "8px" }}>
              <span className="param-title">Confirm Dispatch for {dispatchingPo.poNumber}</span>
              <button type="button" className="mini-action-btn" onClick={() => setDispatchingPo(null)}>Cancel</button>
            </div>
            <div className="inline-crud-grid">
              <div className="auth-field">
                <label htmlFor="disp-eta">Confirmed Delivery ETA</label>
                <input id="disp-eta" type="date" value={dispatchEta} onChange={(e) => setDispatchEta(e.target.value)} required />
              </div>
              <div className="auth-field">
                <label htmlFor="disp-note">Dispatch / Waybill Note</label>
                <input id="disp-note" value={dispatchNote} onChange={(e) => setDispatchNote(e.target.value)} placeholder="Truck plate or batch note" />
              </div>
            </div>
            <div className="inline-crud-actions">
              <button type="submit" className="modal-primary-btn" disabled={isPending}>
                Confirm Dispatch
              </button>
            </div>
          </form>
        )}

        {receivingPo && (
          <form onSubmit={handleSubmitReceive} className="inline-crud-card">
            <div className="param-label-row" style={{ marginBottom: "8px" }}>
              <span className="param-title">Receive Delivery for {receivingPo.poNumber} (Supports Partial Receipts)</span>
              <button type="button" className="mini-action-btn" onClick={() => setReceivingPo(null)}>Cancel</button>
            </div>
            <div className="inline-crud-grid">
              {receivingPo.items.map((item) => {
                const remaining = Math.max(0, Number((item.orderedQty - item.receivedQty).toFixed(3)));
                return (
                  <div key={item.id} className="auth-field">
                    <label htmlFor={`rec-${item.materialId}`}>
                      {item.materialName} (Remaining: {remaining} {item.materialUnit})
                    </label>
                    <input
                      id={`rec-${item.materialId}`}
                      type="number"
                      min={0}
                      max={remaining}
                      step="0.001"
                      value={receiveInputs[item.materialId] ?? "0"}
                      onChange={(e) =>
                        setReceiveInputs((prev) => ({
                          ...prev,
                          [item.materialId]: e.target.value,
                        }))
                      }
                    />
                  </div>
                );
              })}
            </div>
            <div className="inline-crud-actions">
              <button type="submit" className="modal-primary-btn" disabled={isPending}>
                Confirm Receipt &amp; Increment Stock
              </button>
            </div>
          </form>
        )}

        <div className="forecast-table-card">
          <div className="table-wrapper">
            <table className="forecast-table" aria-label="Purchase Orders">
              <thead>
                <tr>
                  <th>PO Number</th>
                  <th>Vendor</th>
                  <th>Line Items (Received / Ordered)</th>
                  <th>Expected ETA</th>
                  <th className="col-metric">Cost</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPos.map((po) => {
                  const statusClass =
                    po.status === "Completed"
                      ? "status-instock"
                      : po.status === "Cancelled"
                      ? "status-critical"
                      : po.status === "Pending Approval"
                      ? "status-reorder"
                      : po.status === "Partially Received"
                      ? "status-active"
                      : "status-preferred";
                  return (
                    <tr key={po.id}>
                      <td className="tabular-figure" style={{ fontWeight: 700 }}>{po.poNumber}</td>
                      <td><strong>{po.vendorName}</strong></td>
                      <td>
                        {po.items.map((i) => (
                          <div key={i.id} style={{ fontSize: "12px" }}>
                            {i.materialName}: <span className="tabular-figure">{i.receivedQty}/{i.orderedQty} {i.materialUnit}</span>
                          </div>
                        ))}
                      </td>
                      <td>{po.expectedDelivery ?? "-"}</td>
                      <td className="metric-cell-value tabular-figure">&#8369;{po.totalCost.toLocaleString()}</td>
                      <td><span className={`status-pill ${statusClass}`}>{po.status}</span></td>
                      <td>
                        <div className="row-actions-wrap">
                          {canApprovePos && po.status === "Pending Approval" && (
                            <button
                              type="button"
                              disabled={isPending}
                              className="mini-action-btn is-berry"
                              onClick={() =>
                                startTransition(async () => {
                                  const res = await approvePurchaseOrderAction(po.id);
                                  setFeedback(res.ok ? `${po.poNumber} approved.` : res.error ?? "Failed");
                                  router.refresh();
                                })
                              }
                            >
                              Approve
                            </button>
                          )}
                          {canManagePos && po.status === "Pending Approval" && (
                            <button
                              type="button"
                              disabled={isPending}
                              className="mini-action-btn"
                              onClick={() => {
                                if (!window.confirm(`Cancel ${po.poNumber}?`)) return;
                                startTransition(async () => {
                                  const res = await cancelPurchaseOrderAction(po.id);
                                  setFeedback(res.ok ? `${po.poNumber} cancelled.` : res.error ?? "Failed");
                                  router.refresh();
                                });
                              }}
                            >
                              Cancel
                            </button>
                          )}
                          {canAcknowledgeDispatch && po.status === "Approved" && (
                            <button
                              type="button"
                              disabled={isPending}
                              className="mini-action-btn"
                              onClick={() => openDispatchPanel(po)}
                            >
                              Mark Dispatched
                            </button>
                          )}
                          {canReceive && ["Approved", "Dispatched", "Partially Received"].includes(po.status) && (
                            <button
                              type="button"
                              disabled={isPending}
                              className="mini-action-btn is-berry"
                              onClick={() => openReceiveModal(po)}
                            >
                              Receive
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
