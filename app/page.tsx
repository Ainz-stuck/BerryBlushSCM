"use client";

import React, { useState } from "react";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import { HeroBanner } from "@/components/HeroBanner";
import { KpiCard } from "@/components/KpiCard";
import { ForecastTable } from "@/components/ForecastTable";
import { ForecastReviewCard } from "@/components/ForecastReviewCard";
import { ActionPanel } from "@/components/ActionPanel";
import { Footer } from "@/components/Footer";
import { ActionModal } from "@/components/ActionModal";
import { ModuleDispatcher } from "@/components/modules/ModuleDispatcher";
import { SAMPLE_KPI_CARDS } from "@/data/mockData";
import {
  StaffRoleType,
  KpiCardItem,
  PlanningActionItem,
} from "@/types";

const WIREFRAME_KPI_CARDS: KpiCardItem[] = [
  {
    id: "kpi-forecasted-cups",
    title: "Forecasted Cups",
    value: "--",
    subtitle: "Predicted next 7-day demand",
    metricDetail: "Trailing sales average across 12oz, 16oz, and Mini cups",
    badgeText: "Rolling 7-Day",
    badgeType: "neutral",
    formulaBadge: "7-Day Moving Avg × 7",
    accentType: "berry",
    iconType: "cup",
  },
  {
    id: "kpi-potential-shortage",
    title: "Potential Shortage",
    value: "--",
    subtitle: "Projected ingredient & cup gaps",
    metricDetail: "Material deficits requiring vendor purchase orders",
    badgeText: "BOM Gap",
    badgeType: "warning",
    formulaBadge: "Required − Projected Available",
    accentType: "rose",
    iconType: "shortage",
  },
  {
    id: "kpi-slow-moving",
    title: "Slow-Moving Items",
    value: "--",
    subtitle: "Low-demand products/materials at risk of excess stock or spoilage",
    metricDetail: "Chilled dairy cream & fresh fruit shelf-life tracking",
    badgeText: "Perishable Risk",
    badgeType: "alert",
    formulaBadge: "Perishable Spoilage Risk",
    accentType: "amber",
    iconType: "slow",
  },
  {
    id: "kpi-pending-purchases",
    title: "Pending Purchases",
    value: "--",
    subtitle: "Open purchase orders & incoming supplier deliveries",
    metricDetail: "Scheduled shipments from dairy & transparent cup vendors",
    badgeText: "Inbound POs",
    badgeType: "info",
    formulaBadge: "Inbound PO Tracking",
    accentType: "blue",
    iconType: "purchase",
  },
];

export default function SupplyChainDashboardPage() {
  const [currentRole, setCurrentRole] = useState<StaffRoleType>(
    "Owner / Demand Planner"
  );
  const [activeViewId, setActiveViewId] = useState<string>("forecast");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [activeModalAction, setActiveModalAction] = useState<PlanningActionItem | null>(null);
  const [isSampleDataMode, setIsSampleDataMode] = useState<boolean>(false);

  const displayedKpis = isSampleDataMode ? SAMPLE_KPI_CARDS : WIREFRAME_KPI_CARDS;

  return (
    <div className="app-shell">
      {/* Keyboard Accessibility Skip Link */}
      <a href="#main-content" className="skip-link">
        Skip to main planning workspace
      </a>

      {/* 1. Top Header / Branding Bar */}
      <Header
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
      />

      <div className="app-main-layout">
        {/* 2. Left Sidebar Navigation Menu */}
        <Sidebar
          activeViewId={activeViewId}
          onSelectView={setActiveViewId}
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        {/* Main Content Area */}
        <main className="main-content-area" id="main-content">
          {activeViewId === "forecast" ? (
            <>
              {/* 3. Hero / System Overview Banner */}
              <HeroBanner />

              {/* 4. Top KPI Summary Cards (4-Column Grid) */}
              <section aria-label="Key Performance Indicators">
                <div className="kpi-grid-container">
                  {displayedKpis.map((card) => (
                    <KpiCard key={card.id} card={card} />
                  ))}
                </div>
              </section>

              {/* 5. Primary Workspace (2-Column Split Layout) */}
              <div className="workspace-split-container">
                {/* Left Panel: Product Demand Forecast Table */}
                <ForecastTable
                  isSampleDataMode={isSampleDataMode}
                  onToggleMode={() => setIsSampleDataMode((prev) => !prev)}
                />

                {/* Right Panel: Forecast Review Card */}
                <ForecastReviewCard isSampleDataMode={isSampleDataMode} />
              </div>

              {/* 6. Bottom Action Panel: Suggested Planning Actions */}
              <ActionPanel onTriggerAction={setActiveModalAction} />
            </>
          ) : (
            <ModuleDispatcher
              activeViewId={activeViewId}
              onReturnToForecast={() => setActiveViewId("forecast")}
            />
          )}
        </main>
      </div>

      {/* 7. Footer / System Status Bar */}
      <Footer />

      {/* Interactive Operational Preview Modal */}
      <ActionModal
        action={activeModalAction}
        currentRole={currentRole}
        onClose={() => setActiveModalAction(null)}
      />
    </div>
  );
}
