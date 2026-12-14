"use client";

import React, { useEffect } from "react";
import { NavItem, StaffRoleType } from "@/types";

interface SidebarProps {
  activeViewId: string;
  userRole: StaffRoleType;
  onSelectView: (viewId: string) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const ROLE_ALLOWED_VIEWS: Record<StaffRoleType, string[]> = {
  "Owner / Demand Planner": [
    "overview",
    "forecast",
    "promotions",
    "reports",
    "orders",
    "sales",
    "inventory",
    "recipes",
    "suppliers",
    "purchaseOrders",
    "users",
  ],
  Administrator: [
    "overview",
    "forecast",
    "promotions",
    "reports",
    "orders",
    "sales",
    "inventory",
    "recipes",
    "suppliers",
    "purchaseOrders",
    "users",
  ],
  "Inventory Staff": [
    "overview",
    "forecast",
    "inventory",
    "recipes",
    "orders",
    "purchaseOrders",
    "reports",
  ],
  "Purchasing Staff": [
    "overview",
    "forecast",
    "suppliers",
    "purchaseOrders",
    "inventory",
    "reports",
  ],
  "Order Staff": [
    "overview",
    "forecast",
    "orders",
    "sales",
    "inventory",
    "recipes",
  ],
  Supplier: ["purchaseOrders", "suppliers"],
  Customer: ["orders", "recipes"],
};

interface WorkflowGroup {
  category: NavItem["category"];
  items: NavItem[];
}

export const WORKFLOW_GROUPS: WorkflowGroup[] = [
  {
    category: "Planning & Analytics",
    items: [
      {
        id: "overview",
        label: "Overview",
        description: "System summary & high-level supply chain health",
        category: "Planning & Analytics",
        icon: "overview",
      },
      {
        id: "forecast",
        label: "Demand Forecast",
        badge: "Primary",
        description: "7-Day rolling moving average prediction & material gaps",
        category: "Planning & Analytics",
        icon: "forecast",
      },
      {
        id: "promotions",
        label: "Promotions",
        description: "School event & holiday calendar for manual plan overrides",
        category: "Planning & Analytics",
        icon: "promotions",
      },
      {
        id: "reports",
        label: "Reports",
        description: "Fast/slow movers, supply gaps, and forecast-vs-actual accuracy",
        category: "Planning & Analytics",
        icon: "reports",
      },
    ],
  },
  {
    category: "Order & Sales Operations",
    items: [
      {
        id: "orders",
        label: "Orders",
        description: "Social-media request encoding, ingredient reservation checks, Confirmed vs. Pending queue",
        category: "Order & Sales Operations",
        icon: "orders",
      },
      {
        id: "sales",
        label: "Sales History",
        description: "Completed daily/weekly unit sales log; excludes cancelled orders",
        category: "Order & Sales Operations",
        icon: "sales",
      },
    ],
  },
  {
    category: "Inventory & Bill of Materials",
    items: [
      {
        id: "inventory",
        label: "Inventory",
        description: "On-hand, reserved, and available stock balances; atomic stock movements",
        category: "Inventory & Bill of Materials",
        icon: "inventory",
      },
      {
        id: "recipes",
        label: "Materials / Recipes",
        description: "Dessert catalog & per-cup bill of materials: graham crackers, creamy filling, strawberry toppings, transparent cups",
        category: "Inventory & Bill of Materials",
        icon: "recipes",
      },
    ],
  },
  {
    category: "Procurement & Administration",
    items: [
      {
        id: "suppliers",
        label: "Suppliers",
        description: "Supplier directory, material sources, and delivery lead times in days",
        category: "Procurement & Administration",
        icon: "suppliers",
      },
      {
        id: "purchaseOrders",
        label: "Purchase Orders",
        description: "Advisory replenishment quantities, PO generation, partial/full receiving logs",
        category: "Procurement & Administration",
        icon: "purchaseOrders",
      },
      {
        id: "users",
        label: "Users & Roles",
        description: "Role-based access control and security logs",
        category: "Procurement & Administration",
        icon: "users",
      },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = WORKFLOW_GROUPS.flatMap((group) => group.items);

export const Sidebar: React.FC<SidebarProps> = ({
  activeViewId,
  userRole,
  onSelectView,
  isOpenMobile,
  onCloseMobile,
}) => {
  const allowedViews = ROLE_ALLOWED_VIEWS[userRole] ?? ["orders"];
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpenMobile) onCloseMobile();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [isOpenMobile, onCloseMobile]);
  const renderIcon = (type: NavItem["icon"]) => {
    const props = {
      width: 16,
      height: 16,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.35,
      strokeLinecap: "round" as const,
      strokeLinejoin: "round" as const,
      "aria-hidden": true,
    };

    switch (type) {
      case "overview":
        return (
          <svg {...props}>
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
          </svg>
        );
      case "forecast":
        return (
          <svg {...props}>
            <path d="M3 3v18h18" />
            <path d="m19 9-5 5-4-4-3 3" />
            <circle cx="19" cy="9" r="1.5" />
          </svg>
        );
      case "sales":
        return (
          <svg {...props}>
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15.5 14" />
          </svg>
        );
      case "inventory":
        return (
          <svg {...props}>
            <path d="m7.5 4.27 9 5.15" />
            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
            <path d="m3.3 7 8.7 5 8.7-5" />
            <path d="M12 22V12" />
          </svg>
        );
      case "recipes":
        return (
          <svg {...props}>
            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
            <path d="M7 7h9" />
            <path d="M7 11h9" />
            <path d="M7 15h5" />
          </svg>
        );
      case "suppliers":
        return (
          <svg {...props}>
            <rect x="1.5" y="4" width="14" height="12" rx="1.5" />
            <polygon points="15.5 8 19.5 8 22.5 11 22.5 16 15.5 16 15.5 8" />
            <circle cx="5.5" cy="18.5" r="2" />
            <circle cx="18.5" cy="18.5" r="2" />
          </svg>
        );
      case "purchaseOrders":
        return (
          <svg {...props}>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
        );
      case "promotions":
        return (
          <svg {...props}>
            <rect x="3" y="4" width="18" height="17" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        );
      case "orders":
        return (
          <svg {...props}>
            <circle cx="9" cy="20" r="1.2" />
            <circle cx="18.5" cy="20" r="1.2" />
            <path d="M2.5 3h2.2l2.4 11.5a1.5 1.5 0 0 0 1.5 1.2h9.6a1.5 1.5 0 0 0 1.4-1.1l1.5-6.6H6" />
          </svg>
        );
      case "reports":
        return (
          <svg {...props}>
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="14" />
          </svg>
        );
      case "users":
        return (
          <svg {...props}>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="3.5" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && <div className="sidebar-backdrop" onClick={onCloseMobile} />}

      <aside className={`sidebar-container ${isOpenMobile ? "open" : ""}`} aria-label="Main Sidebar Navigation">
        <div className="sidebar-scrollable-body">
          {WORKFLOW_GROUPS.map((group) => {
            const visibleItems = group.items.filter((i) =>
              allowedViews.includes(i.id)
            );
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.category} className="sidebar-workflow-section">
                <div className="sidebar-workflow-heading">
                  <span className="sidebar-section-title">{group.category}</span>
                </div>
                <ul className="sidebar-nav-list">
                  {visibleItems.map((item) => {
                    const isActive = item.id === activeViewId;
                    return (
                      <li key={item.id} className="sidebar-nav-item">
                        <button
                          type="button"
                          className={`sidebar-nav-btn ${isActive ? "active" : ""}`}
                          onClick={() => {
                            onSelectView(item.id);
                            if (isOpenMobile) onCloseMobile();
                          }}
                          title={item.description}
                        >
                          <span className="sidebar-nav-icon">{renderIcon(item.icon)}</span>
                          <span className="sidebar-nav-label">{item.label}</span>
                          {item.badge && <span className="sidebar-nav-badge">{item.badge}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-status-box">
            <span className="sidebar-status-label">Forecasting Engine</span>
            <span className="sidebar-status-value">
              <span className="sidebar-status-pulse" aria-hidden="true"></span>
              7-Day Rolling Moving Avg
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};
