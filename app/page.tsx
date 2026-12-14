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
  const [isSampleDataMode, setIsSampleDataMode] = useState<boolean>(true);

  const displayedKpis = isSampleDataMode ? SAMPLE_KPI_CARDS : WIREFRAME_KPI_CARDS;

  return (
    <div className="app-shell">
      {/* Subtle Fixed Paper Grain Overlay (GPU-safe, non-scrolling) */}
      <div className="editorial-grain-overlay" aria-hidden="true" />

      {/* Keyboard Accessibility Skip Link */}
      <a href="#main-content" className="skip-link">
        Skip to main planning workspace
      </a>

      {/* 1. Detached Fluid Island Top Header */}
      <Header
        currentRole={currentRole}
        onRoleChange={setCurrentRole}
        onToggleMobileSidebar={() => setIsMobileSidebarOpen((prev) => !prev)}
        isMobileSidebarOpen={isMobileSidebarOpen}
      />

      <div className="app-main-layout">
        {/* 2. Left Navigation Rail / Staggered Glass Drawer */}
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
              {/* 3. Workspace Editorial Intro + Mode Toggle + Collapsible Context */}
              <HeroBanner
                isSampleDataMode={isSampleDataMode}
                onSetSampleDataMode={setIsSampleDataMode}
              />

              {/* 4. Top KPI Summary Cards (4-Column Double-Bezel Bento Grid) */}
              <section aria-label="Key Performance Indicators" className="animate-entry delay-1">
                <div className="kpi-grid-container">
                  {displayedKpis.map((card) => (
                    <KpiCard key={card.id} card={card} />
                  ))}
                </div>
              </section>

              {/* 5. Primary Workspace (60% / 40% Asymmetric Split) */}
              <div className="workspace-split-container animate-entry delay-2">
                <ForecastTable isSampleDataMode={isSampleDataMode} />
                <ForecastReviewCard isSampleDataMode={isSampleDataMode} />
              </div>

              {/* 6. Bottom Action Dock */}
              <div className="animate-entry delay-3">
                <ActionPanel onTriggerAction={setActiveModalAction} />
              </div>
            </>
          ) : (
            <div className="animate-entry">
              <ModuleDispatcher
                activeViewId={activeViewId}
                onReturnToForecast={() => setActiveViewId("forecast")}
              />
            </div>
          )}
        </main>
      </div>

      {/* 7. Minimal Operational Colophon */}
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
