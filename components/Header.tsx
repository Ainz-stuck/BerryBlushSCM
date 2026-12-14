"use client";

import React from "react";
import { StaffRoleType } from "@/types";

interface HeaderProps {
  currentRole: StaffRoleType;
  onRoleChange: (role: StaffRoleType) => void;
  onToggleMobileSidebar: () => void;
  isMobileSidebarOpen?: boolean;
}

export interface RoleDetail {
  role: StaffRoleType;
  shortLabel: string;
  scope: string;
}

export const ROLE_DETAILS: Record<StaffRoleType, RoleDetail> = {
  "Owner / Demand Planner": {
    role: "Owner / Demand Planner",
    shortLabel: "Owner",
    scope: "Reviews forecasts, records promo dates, approves planning overrides, views KPI gaps",
  },
  "Inventory Staff": {
    role: "Inventory Staff",
    shortLabel: "Inventory",
    scope: "Monitors on-hand/reserved/expiring materials, logs receipts/usage, reviews shortages",
  },
  "Purchasing Staff": {
    role: "Purchasing Staff",
    shortLabel: "Purchasing",
    scope: "Reviews forecasted material gaps, checks supplier lead times, creates POs, records partial/full deliveries",
  },
  "Order Staff": {
    role: "Order Staff",
    shortLabel: "Orders",
    scope: "Encodes social-media customer requests, checks/releases ingredient reservations, updates fulfillment statuses",
  },
  "Administrator": {
    role: "Administrator",
    shortLabel: "Admin",
    scope: "Maintains user accounts, role permissions, and system configuration",
  },
};

const ROLES: StaffRoleType[] = [
  "Owner / Demand Planner",
  "Inventory Staff",
  "Purchasing Staff",
  "Order Staff",
  "Administrator",
];

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  onRoleChange,
  onToggleMobileSidebar,
  isMobileSidebarOpen = false,
}) => {
  const activeRoleInfo = ROLE_DETAILS[currentRole];

  return (
    <header className="fluid-island-wrap" role="banner">
      <div className="fluid-island-bar">
        {/* Left: Morphing Hamburger + Artisanal Brand Wordmark */}
        <div className="header-left">
          <button
            type="button"
            className={`mobile-menu-btn hamburger-morph ${isMobileSidebarOpen ? "is-open" : ""}`}
            onClick={onToggleMobileSidebar}
            aria-expanded={isMobileSidebarOpen}
            aria-label={isMobileSidebarOpen ? "Close navigation menu" : "Open navigation menu"}
          >
            <span className="morph-bar bar-top" aria-hidden="true" />
            <span className="morph-bar bar-mid" aria-hidden="true" />
            <span className="morph-bar bar-bot" aria-hidden="true" />
          </button>

          <div className="brand-badge">
            <div className="brand-logo-mark" title="Berry Blush Delight Cups">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 7H6l1.3 12.2a2 2 0 0 0 2 1.8h5.4a2 2 0 0 0 2-1.8L18 7Z" />
                <path d="M4.5 7h15" />
                <path d="M7.2 12h9.6" />
                <path d="M8 16.5h8" />
                <circle cx="12" cy="4" r="1.2" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <div className="brand-titles">
              <span className="brand-wordmark">Berry Blush</span>
              <span className="brand-divider" aria-hidden="true" />
              <span className="brand-app-label">Supply Planning</span>
            </div>
          </div>
        </div>

        {/* Right: Quiet Channel Status + Role Switcher */}
        <div className="header-right">
          <div
            className="channel-notice-pill"
            title="Customer orders from Instagram, TikTok, and phone are staff-encoded manually (no external POS API)."
          >
            <span className="notice-dot" aria-hidden="true" />
            <span>Manual Social Encoding</span>
          </div>

          <div
            className="role-switcher-pill"
            title={`Active Role: ${currentRole} — ${activeRoleInfo.scope}`}
          >
            <span className="role-avatar" aria-hidden="true">
              {currentRole.charAt(0)}
            </span>
            <select
              id="staff-role-select"
              name="staffRole"
              className="role-select"
              value={currentRole}
              onChange={(e) => onRoleChange(e.target.value as StaffRoleType)}
              aria-label="Select Authorized Internal Role"
            >
              {ROLES.map((role) => (
                <option key={role} value={role} title={ROLE_DETAILS[role].scope}>
                  {role}
                </option>
              ))}
            </select>
            <span className="role-arrow" aria-hidden="true">
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
