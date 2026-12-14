"use client";

import React from "react";
import { MOCK_STAFF_USERS } from "@/data/mockData";

export const UsersRolesView: React.FC = () => {
  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            Internal Users &amp; Role-Based Access Control (RBAC)
          </h2>
          <span className="module-header-subtitle">
            5 authorized internal staff roles governing inventory counts, recipe engineering, purchasing, and forecasting
          </span>
        </div>
      </div>

      <div className="module-content-body">
        <div className="forecast-table-card">
          <div className="table-wrapper">
            <table className="forecast-table" aria-label="Internal Staff and Role-Based Access Control Table">
              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Internal Role</th>
                  <th>Department</th>
                  <th>Shift Status</th>
                  <th>Last Session</th>
                  <th>Permission Scope &amp; Responsibilities</th>
                </tr>
              </thead>
              <tbody>
                {MOCK_STAFF_USERS.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.fullName}</strong>
                      <div style={{ fontSize: "11px", color: "var(--text-slate-400)" }}>
                        @{user.username}
                      </div>
                    </td>
                    <td>
                      <span className="status-pill status-active">{user.role}</span>
                    </td>
                    <td>{user.department}</td>
                    <td>
                      <span
                        className={`status-pill ${
                          user.status === "On Shift" || user.status === "Active"
                            ? "status-instock"
                            : "status-reorder"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td style={{ fontSize: "12px", color: "var(--text-slate-500)" }}>
                      {user.lastLogin}
                    </td>
                    <td style={{ maxWidth: "320px", fontSize: "11.5px", color: "var(--text-slate-600)" }}>
                      {user.permissionsScope}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

