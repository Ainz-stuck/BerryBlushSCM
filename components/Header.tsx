"use client";

import React from "react";
import { StaffRoleType } from "@/types";

interface HeaderProps {
  currentRole: StaffRoleType;
  onRoleChange: (role: StaffRoleType) => void;
  onToggleMobileSidebar: () => void;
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
}) => {
  const activeRoleInfo = ROLE_DETAILS[currentRole];

  return (
    <header className="header-container" role="banner">
      <div className="header-inner">
        {/* Left: Mobile Toggle + Artisanal Brand Logo + Titles */}
        <div className="header-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onToggleMobileSidebar}
            aria-label="Toggle navigation menu"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>

          <div className="brand-badge">
            <div className="brand-logo-icon" title="Berry Blush Artisanal Layered Dessert Cup Mark">
              {/* Bespoke 3-Tier Layered Dessert Cup Emblem */}
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 6H5l1.4 13.2a2 2 0 0 0 2 1.8h7.2a2 2 0 0 0 2-1.8L19 6Z" fill="#FFF5F8" />
                <path d="M4 6h16" strokeWidth="2" />
                {/* Tier 1: Graham Crumb Crust */}
                <path d="M8.2 18h7.6" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
                {/* Tier 2: Chilled Dairy Sweet Cream */}
                <path d="M7.4 13h9.2" stroke="#9F3455" strokeWidth="2" strokeDasharray="1.5 2" />
                {/* Tier 3: Strawberry Compote Crown */}
                <path d="M6.7 9h10.6" stroke="#C84B71" strokeWidth="2" />
                <circle cx="12" cy="3.5" r="1.5" fill="#C84B71" stroke="none" />
              </svg>
            </div>
            <div className="brand-titles">
              <h1 className="brand-main-title">
                <span className="brand-name-heavy">BERRY BLUSH</span>
                <span className="brand-app-label">Supply Chain Planning Dashboard</span>
                <span className="brand-pill brand-pill-desktop">Internal SCM</span>
              </h1>
              <p className="brand-subtitle">
                Demand Planning &amp; Supply Balance &mdash; An E-Commerce Supply Chain Solution
              </p>
            </div>
          </div>
        </div>

        {/* Right: Operational Mode Indicator + Role-Based Access Switcher */}
        <div className="header-right">
          {/* Subtle Operational Mode Indicator */}
          <div
            className="channel-notice-pill"
            title="Customer orders from social channels (Instagram / TikTok) and supplier updates are staff-encoded manually (no external POS or direct e-commerce API integration)."
          >
            <span className="notice-dot" aria-hidden="true"></span>
            <span className="notice-text">Manual Social-Media Order Encoding</span>
          </div>

          {/* Interactive Role Switcher Card */}
          <div
            className="role-switcher-card"
            title={`Active Role: ${currentRole} — ${activeRoleInfo.scope}`}
          >
            <div className="role-avatar" aria-hidden="true">
              {currentRole.charAt(0)}
            </div>
            <div className="role-selector-wrap">
              <span className="role-label-tiny">Internal Role</span>
              <select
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
            </div>
            <span className="role-arrow" aria-hidden="true">
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
