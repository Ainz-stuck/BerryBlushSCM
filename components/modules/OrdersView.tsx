"use client";

import React from "react";
import { MOCK_CUSTOMER_ORDERS } from "@/data/mockData";

export const OrdersView: React.FC = () => {
  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="8" cy="21" r="1" />
              <circle cx="19" cy="21" r="1" />
              <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
            </svg>
            Customer Orders &amp; Social Media Encoding
          </h2>
          <span className="module-header-subtitle">
            Manual customer order intake from Instagram, TikTok &amp; Facebook direct messages
          </span>
        </div>
      </div>

      <div className="module-content-body">
        <div className="forecast-table-card">
          <div className="table-wrapper">
            <table className="forecast-table" aria-label="Customer Orders Encoded from Social Media Channels Table">
              <thead>
                <tr>
                  <th>Order Code</th>
                  <th>Customer Name</th>
                  <th>Social Channel</th>
                  <th>Dessert Items Ordered</th>
                  <th className="col-metric">Cup Count</th>
                  <th className="col-metric">Order Total</th>
                  <th>Pickup / Delivery</th>
                  <th>Fulfillment Status</th>
                </tr>
              </thead>
              <tbody>
                {MOCK_CUSTOMER_ORDERS.map((ord) => {
                  let statusClass = "status-instock";
                  if (ord.status === "New") statusClass = "status-reorder";
                  if (ord.status === "In Preparation") statusClass = "status-preferred";
                  if (ord.status === "Ready for Pickup") statusClass = "status-active";

                  return (
                    <tr key={ord.id}>
                      <td style={{ fontWeight: 800, fontFamily: "var(--font-mono)" }}>
                        {ord.orderCode}
                      </td>
                      <td>
                        <strong>{ord.customerName}</strong>
                      </td>
                      <td>
                        <span className="status-pill status-active">{ord.channel}</span>
                      </td>
                      <td>{ord.itemsOrdered}</td>
                      <td className="metric-cell-value">{ord.cupCount}</td>
                      <td className="metric-cell-value" style={{ color: "var(--color-berry-deep)" }}>
                        {ord.orderTotal}
                      </td>
                      <td style={{ fontWeight: 600 }}>{ord.scheduledPickup}</td>
                      <td>
                        <span className={`status-pill ${statusClass}`}>{ord.status}</span>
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

