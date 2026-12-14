"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DashboardWorkspaceData, StaffUserRecord } from "@/types";
import { updateUserRoleAction } from "@/app/actions/scm";

interface UsersRolesViewProps {
  workspace: DashboardWorkspaceData;
}

export const UsersRolesView: React.FC<UsersRolesViewProps> = ({
  workspace,
}) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [editing, setEditing] = useState<StaffUserRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleGroupFilter, setRoleGroupFilter] = useState<"All" | "Staff" | "Supplier" | "Customer">("All");
  const [roleId, setRoleId] = useState<number>(1);
  const [supplierId, setSupplierId] = useState<string>("");
  const [department, setDepartment] = useState<string>("");
  const [status, setStatus] = useState<string>("Active");
  const [feedback, setFeedback] = useState<string | null>(null);

  const isAdmin = workspace.currentUser.role === "Administrator";
  const q = searchQuery.trim().toLowerCase();
  const filteredUsers = workspace.users.filter((u) => {
    if (roleGroupFilter === "Customer" && u.role !== "Customer") return false;
    if (roleGroupFilter === "Supplier" && u.role !== "Supplier") return false;
    if (roleGroupFilter === "Staff" && (u.role === "Customer" || u.role === "Supplier")) return false;
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q) ||
      u.department.toLowerCase().includes(q)
    );
  });

  const startEdit = (user: StaffUserRecord) => {
    setEditing(user);
    setRoleId(user.roleId);
    setSupplierId(user.supplierId ?? "");
    setDepartment(user.department);
    setStatus(user.status);
    setFeedback(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFeedback(null);
    startTransition(async () => {
      const res = await updateUserRoleAction({
        userId: editing.id,
        roleId: Number(roleId),
        supplierId: supplierId || null,
        department,
        status,
      });
      if (!res.ok) {
        setFeedback(res.error ?? "Failed to update user.");
        return;
      }
      setEditing(null);
      setFeedback(`Updated role permissions for ${editing.fullName}.`);
      router.refresh();
    });
  };

  return (
    <div className="module-view-card">
      <div className="module-header-bar">
        <div className="module-header-titles">
          <h2 className="module-header-title">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-berry)" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="3.5" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            Users &amp; Role-Based Access Control
          </h2>
          <span className="module-header-subtitle">
            Authenticated staff, supplier, and customer profiles enforced by PostgreSQL RLS
          </span>
        </div>
        <div className="module-header-actions" style={{ flexWrap: "wrap" }}>
          <input
            type="search"
            className="module-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search user, role, or email..."
            aria-label="Search users"
            style={{ width: "190px" }}
          />
          <select
            className="module-search-input"
            value={roleGroupFilter}
            onChange={(e) =>
              setRoleGroupFilter(e.target.value as "All" | "Staff" | "Supplier" | "Customer")
            }
            aria-label="Filter accounts by role group"
            style={{ width: "145px" }}
          >
            <option value="All">All Accounts</option>
            <option value="Staff">Internal Staff</option>
            <option value="Supplier">Suppliers</option>
            <option value="Customer">Customers</option>
          </select>
        </div>
      </div>

      <div className="module-content-body module-list-stack">
        {feedback && <div className="inline-feedback-banner">{feedback}</div>}

        {editing && isAdmin && (
          <form onSubmit={handleSave} className="inline-crud-card">
            <div className="param-label-row" style={{ marginBottom: "8px" }}>
              <span className="param-title">Edit Access for {editing.fullName}</span>
              <button type="button" className="mini-action-btn" onClick={() => setEditing(null)}>Cancel</button>
            </div>
            <div className="inline-crud-grid">
              <div className="auth-field">
                <label htmlFor="u-role">Assigned Role</label>
                <select id="u-role" value={roleId} onChange={(e) => setRoleId(Number(e.target.value))}>
                  {workspace.roles.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div className="auth-field">
                <label htmlFor="u-sup">Linked Supplier (if Supplier role)</label>
                <select id="u-sup" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
                  <option value="">None</option>
                  {workspace.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.vendorName}</option>
                  ))}
                </select>
              </div>
              <div className="auth-field">
                <label htmlFor="u-dept">Department</label>
                <input id="u-dept" value={department} onChange={(e) => setDepartment(e.target.value)} required />
              </div>
              <div className="auth-field">
                <label htmlFor="u-stat">Status</label>
                <select id="u-stat" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="Active">Active</option>
                  <option value="On Shift">On Shift</option>
                  <option value="Away">Away</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="inline-crud-actions">
              <button type="submit" className="modal-primary-btn" disabled={isPending}>Save Permissions</button>
            </div>
          </form>
        )}

        <div className="forecast-table-card">
          <div className="table-wrapper">
            <table className="forecast-table" aria-label="Users and Roles Table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Permissions Scope</th>
                  {isAdmin && <th>Manage</th>}
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.fullName}</strong>
                      <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>{user.email}</div>
                    </td>
                    <td><span className="status-pill status-active">{user.role}</span></td>
                    <td>{user.department}</td>
                    <td>
                      <span className={`status-pill ${user.status === "Inactive" ? "status-critical" : "status-instock"}`}>
                        {user.status}
                      </span>
                      <div style={{ fontSize: "10.5px", color: "var(--ink-muted)", marginTop: "3px" }}>
                        {user.lastLoginAt
                          ? `Last login: ${new Date(user.lastLoginAt).toLocaleString()}`
                          : "No login yet"}
                      </div>
                    </td>
                    <td style={{ fontSize: "12px", color: "var(--ink-secondary)" }}>{user.permissionsScope}</td>
                    {isAdmin && (
                      <td>
                        <button type="button" className="mini-action-btn" onClick={() => startEdit(user)}>
                          Edit Role
                        </button>
                      </td>
                    )}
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
