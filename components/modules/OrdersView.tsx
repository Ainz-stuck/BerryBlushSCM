"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DashboardWorkspaceData } from "@/types";
import {
  confirmOrderAction,
  createOrderAction,
  transitionOrderAction,
} from "@/app/actions/scm";

interface OrdersViewProps {
  workspace: DashboardWorkspaceData;
}

export const OrdersView: React.FC<OrdersViewProps> = ({ workspace }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showCreate, setShowCreate] = useState(false);
  const [customerName, setCustomerName] = useState(
    workspace.currentUser.role === "Customer" ? workspace.currentUser.fullName : ""
  );
  const [channel, setChannel] = useState("Instagram");
  const [scheduledPickup, setScheduledPickup] = useState("Today, 4:00 PM");
  const [productId, setProductId] = useState(workspace.products[0]?.id ?? "");
  const [quantity, setQuantity] = useState("2");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [shortageAlerts, setShortageAlerts] = useState<
    { material_name: string; unit: string; required: number; available: number; short_by: number }[]
  >([]);

  const role = workspace.currentUser.role;
  const canManageOrders = ["Order Staff", "Owner / Demand Planner", "Administrator"].includes(role);
  const canPlaceOrders = canManageOrders || role === "Customer";

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setShortageAlerts([]);
    startTransition(async () => {
      const res = await createOrderAction({
        customerName,
        channel,
        scheduledPickup,
        items: [{ productId, quantity: Number(quantity) }],
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Failed to create order.");
        return;
      }
      setShowCreate(false);
      if (role !== "Customer") setCustomerName("");
      setFeedback(`Order ${res.data?.orderCode ?? ""} recorded.`);
      router.refresh();
    });
  };

  const handleConfirm = (orderId: string, deductNow: boolean) => {
    setFeedback(null);
    setShortageAlerts([]);
    startTransition(async () => {
      const res = await confirmOrderAction(orderId, deductNow);
      if (!res.ok) {
        setFeedback(res.error ?? "Confirmation failed.");
        return;
      }
      if (res.data && !res.data.ok && res.data.shortages?.length) {
        setShortageAlerts(res.data.shortages);
        setFeedback("Order moved to Pending Stock due to material shortage.");
      } else {
        setFeedback(
          deductNow
            ? "Order deducted on-hand stock atomically and started preparation."
            : "Recipe materials reserved atomically and order confirmed."
        );
      }
      router.refresh();
    });
  };

  const handleTransition = (
    orderId: string,
    target: "In Preparation" | "Ready for Pickup" | "Fulfilled" | "Cancelled"
  ) => {
    setFeedback(null);
    setShortageAlerts([]);
    startTransition(async () => {
      const res = await transitionOrderAction(orderId, target);
      if (!res.ok) {
        setFeedback(res.error ?? "Update failed.");
        return;
      }
      setFeedback(`Order updated to ${res.data?.status ?? target}.`);
      router.refresh();
    });
  };

  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="9" cy="20" r="1.2" />
              <circle cx="18.5" cy="20" r="1.2" />
              <path d="M2.5 3h2.2l2.4 11.5a1.5 1.5 0 0 0 1.5 1.2h9.6a1.5 1.5 0 0 0 1.4-1.1l1.5-6.6H6" />
            </svg>
            Customer Orders &amp; Atomic BOM Reservations
          </h2>
          <span className="module-header-subtitle">
            Validating live recipe materials before atomic reservation, deduction, and fulfillment
          </span>
        </div>

        {canPlaceOrders && (
          <button
            type="button"
            className="mode-toggle-btn"
            onClick={() => setShowCreate((prev) => !prev)}
          >
            <span>{showCreate ? "Cancel" : "+ New Order"}</span>
          </button>
        )}
      </div>

      <div className="module-content-body module-list-stack">
        {feedback && <div className="inline-feedback-banner">{feedback}</div>}

        {shortageAlerts.length > 0 && (
          <div className="auth-alert auth-alert-error">
            <strong>Stock Shortage Blocked Confirmation:</strong>
            <ul style={{ marginTop: "6px", paddingLeft: "18px" }}>
              {shortageAlerts.map((s) => (
                <li key={s.material_name}>
                  {s.material_name}: required {s.required} {s.unit}, available {s.available} {s.unit} (short by {s.short_by} {s.unit})
                </li>
              ))}
            </ul>
          </div>
        )}

        {showCreate && (
          <form onSubmit={handleCreate} className="inline-crud-card">
            <div className="inline-crud-grid">
              {role !== "Customer" && (
                <div className="auth-field">
                  <label htmlFor="ord-cust">Customer Name</label>
                  <input
                    id="ord-cust"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                    placeholder="Customer full name"
                  />
                </div>
              )}

              {role !== "Customer" && (
                <div className="auth-field">
                  <label htmlFor="ord-channel">Social Channel</label>
                  <select
                    id="ord-channel"
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                  >
                    <option value="Instagram">Instagram</option>
                    <option value="TikTok">TikTok</option>
                    <option value="Facebook">Facebook</option>
                    <option value="Direct Phone">Direct Phone</option>
                  </select>
                </div>
              )}

              <div className="auth-field">
                <label htmlFor="ord-prod">Product</label>
                <select
                  id="ord-prod"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  required
                >
                  {workspace.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (&#8369;{p.unitPrice.toFixed(0)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="auth-field">
                <label htmlFor="ord-qty">Cup / Bundle Qty</label>
                <input
                  id="ord-qty"
                  type="number"
                  min={1}
                  step={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="ord-pickup">Pickup Window</label>
                <input
                  id="ord-pickup"
                  value={scheduledPickup}
                  onChange={(e) => setScheduledPickup(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="inline-crud-actions">
              <button type="submit" className="modal-primary-btn" disabled={isPending}>
                {isPending ? "Saving..." : "Submit Order"}
              </button>
            </div>
          </form>
        )}

        <div className="forecast-table-card">
          <div className="table-wrapper">
            <table className="forecast-table" aria-label="Customer Orders">
              <thead>
                <tr>
                  <th>Order Code</th>
                  <th>Customer</th>
                  <th>Channel</th>
                  <th>Items Ordered</th>
                  <th className="col-metric">Total</th>
                  <th>Status</th>
                  {canManageOrders && <th>Workflow Actions</th>}
                </tr>
              </thead>
              <tbody>
                {workspace.orders.map((ord) => {
                  const statusClass =
                    ord.status === "Fulfilled" || ord.status === "Ready for Pickup"
                      ? "status-instock"
                      : ord.status === "Pending Stock" || ord.status === "Cancelled"
                      ? "status-critical"
                      : ord.status === "Confirmed"
                      ? "status-preferred"
                      : "status-reorder";

                  return (
                    <tr key={ord.id}>
                      <td className="tabular-figure" style={{ fontWeight: 700 }}>{ord.orderCode}</td>
                      <td>
                        <strong>{ord.customerName}</strong>
                        <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                          {ord.scheduledPickup ?? "-"}
                        </div>
                      </td>
                      <td><span className="editorial-tag-pill">{ord.channel}</span></td>
                      <td>{ord.items.map((i) => `${i.quantity}x ${i.productName}`).join(", ")}</td>
                      <td className="metric-cell-value tabular-figure">
                        &#8369;{ord.totalAmount.toLocaleString()}
                      </td>
                      <td><span className={`status-pill ${statusClass}`}>{ord.status}</span></td>
                      {canManageOrders && (
                        <td>
                          <div className="row-actions-wrap">
                            {(ord.status === "New" || ord.status === "Pending Stock") && (
                              <>
                                <button
                                  type="button"
                                  disabled={isPending}
                                  className="mini-action-btn"
                                  onClick={() => handleConfirm(ord.id, false)}
                                >
                                  Reserve
                                </button>
                                <button
                                  type="button"
                                  disabled={isPending}
                                  className="mini-action-btn is-berry"
                                  onClick={() => handleConfirm(ord.id, true)}
                                >
                                  Deduct
                                </button>
                              </>
                            )}
                            {ord.status === "Confirmed" && (
                              <button
                                type="button"
                                disabled={isPending}
                                className="mini-action-btn is-berry"
                                onClick={() => handleTransition(ord.id, "In Preparation")}
                              >
                                Deduct &amp; Prep
                              </button>
                            )}
                            {ord.status === "In Preparation" && (
                              <button
                                type="button"
                                disabled={isPending}
                                className="mini-action-btn is-berry"
                                onClick={() => handleTransition(ord.id, "Ready for Pickup")}
                              >
                                Mark Ready
                              </button>
                            )}
                            {ord.status === "Ready for Pickup" && (
                              <button
                                type="button"
                                disabled={isPending}
                                className="mini-action-btn is-berry"
                                onClick={() => handleTransition(ord.id, "Fulfilled")}
                              >
                                Fulfill
                              </button>
                            )}
                            {["New", "Pending Stock", "Confirmed"].includes(ord.status) && (
                              <button
                                type="button"
                                disabled={isPending}
                                className="mini-action-btn"
                                onClick={() => handleTransition(ord.id, "Cancelled")}
                              >
                                Cancel
                              </button>
                            )}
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
      </div>
    </div>
  );
};
