"use client";

import React, { useState } from "react";
import { Header } from "@/components/Header";
import { ROLE_ALLOWED_VIEWS, Sidebar } from "@/components/Sidebar";
import { KpiCard } from "@/components/KpiCard";
import { ForecastTable } from "@/components/ForecastTable";
import { ForecastReviewCard } from "@/components/ForecastReviewCard";
import { ModuleDispatcher } from "@/components/modules/ModuleDispatcher";
import type {
  DashboardWorkspaceData,
  KpiCardItem,
} from "@/types";

interface DashboardClientProps {
  workspace: DashboardWorkspaceData;
}

export const DashboardClient: React.FC<DashboardClientProps> = ({
  workspace,
}) => {
  const defaultTab =
    workspace.currentUser.role === "Customer"
      ? "orders"
      : workspace.currentUser.role === "Supplier"
      ? "purchaseOrders"
      : "forecast";

  const allowedViews = ROLE_ALLOWED_VIEWS[workspace.currentUser.role] ?? ["orders"];
  const [activeViewId, setActiveViewId] = useState<string>(defaultTab);
  const effectiveViewId = allowedViews.includes(activeViewId) ? activeViewId : defaultTab;
  const handleSelectView = (viewId: string) => {
    if (allowedViews.includes(viewId)) {
      setActiveViewId(viewId);
      if (typeof window !== "undefined") {
        window.scrollTo(0, 0);
      }
    }
  };
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  const totalForecastUnits = workspace.forecasts.reduce(
    (sum, r) => sum + (r.adjusted7dUnits || r.next7dPredictedUnits),
    0
  );
  const totalDailyAvg = workspace.forecasts.reduce(
    (sum, r) => sum + r.dailyMovingAvg,
    0
  );
  const shortageRows = workspace.materialGaps.filter((g) => g.shortageQty > 0);
  const slowItems = workspace.materials.filter((m) => m.isSlowMoving);
  const openPos = workspace.purchaseOrders.filter((po) =>
    ["Pending Approval", "Approved", "Dispatched", "Partially Received"].includes(
      po.status
    )
  );

  const liveKpiCards: KpiCardItem[] = [
    {
      id: "kpi-forecasted-cups",
      title: "Forecasted Cups",
      value: `${totalForecastUnits}`,
      subtitle: "Predicted next 7-day demand",
      metricDetail: `Daily moving average: ${totalDailyAvg.toFixed(1)} units/day`,
      badgeText: "7-Day Moving Avg × 7",
      badgeType: workspace.operatingDaysCount >= 7 ? "emerald" : "warning",
      formulaBadge: "7-Day Moving Avg × 7",
      accentType: "berry",
      iconType: "cup",
    },
    {
      id: "kpi-potential-shortage",
      title: "Potential Shortage",
      value: `${shortageRows.length} ${shortageRows.length === 1 ? "Item" : "Items"}`,
      subtitle: "Projected ingredient & cup gaps",
      metricDetail:
        shortageRows.length > 0
          ? `${shortageRows[0].materialName} short ${shortageRows[0].shortageQty} ${shortageRows[0].unit}`
          : "All BOM materials covered by stock & POs",
      badgeText: "Required − Projected Available",
      badgeType: shortageRows.length > 0 ? "alert" : "emerald",
      formulaBadge: "Required − Projected Available",
      accentType: "rose",
      iconType: "shortage",
    },
    {
      id: "kpi-slow-moving",
      title: "Slow-Moving Items",
      value: `${slowItems.length} ${slowItems.length === 1 ? "Material" : "Materials"}`,
      subtitle: "Perishable or slow-velocity materials",
      metricDetail:
        slowItems.length > 0
          ? `${slowItems[0].name} (${slowItems[0].availableQty} ${slowItems[0].unit})`
          : "No slow-moving risk items",
      badgeText: "Perishable Spoilage Risk",
      badgeType: slowItems.length > 0 ? "warning" : "emerald",
      formulaBadge: "Perishable Spoilage Risk",
      accentType: "amber",
      iconType: "slow",
    },
    {
      id: "kpi-pending-purchases",
      title: "Pending Purchases",
      value: `${openPos.length} Open`,
      subtitle: "Approved, dispatched & pending POs",
      metricDetail:
        openPos.length > 0
          ? `${openPos[0].poNumber} (${openPos[0].vendorName})`
          : "No open purchase orders",
      badgeText: "Inbound PO Tracking",
      badgeType: "info",
      formulaBadge: "Inbound PO Tracking",
      accentType: "blue",
      iconType: "purchase",
    },
  ];

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main planning workspace
      </a>

      <Header
        currentUser={workspace.currentUser}
        onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
        isMobileSidebarOpen={isMobileSidebarOpen}
      />

      <div className="app-main-layout">
        <Sidebar
          activeViewId={effectiveViewId}
          userRole={workspace.currentUser.role}
          onSelectView={handleSelectView}
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        <main className="main-content-area" id="main-content">
          {effectiveViewId === "forecast" &&
          workspace.currentUser.role !== "Customer" &&
          workspace.currentUser.role !== "Supplier" ? (
            <>
              <div className="page-heading-bar">
                <div>
                  <h1 className="page-heading-title">Demand Forecast</h1>
                  <p className="page-heading-sub">
                    7-day moving average from completed orders
                  </p>
                </div>
              </div>

              <section aria-label="Key Performance Indicators">
                <div className="kpi-grid-container">
                  {liveKpiCards.map((card) => (
                    <KpiCard key={card.id} card={card} />
                  ))}
                </div>
              </section>

              <div className="workspace-split-container">
                <ForecastTable forecasts={workspace.forecasts} />
                <ForecastReviewCard
                  workspace={workspace}
                  onNavigateModule={handleSelectView}
                />
              </div>
            </>
          ) : (
            <div className="animate-entry">
              <ModuleDispatcher
                activeViewId={effectiveViewId}
                workspace={workspace}
                onReturnToForecast={() => handleSelectView("forecast")}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
