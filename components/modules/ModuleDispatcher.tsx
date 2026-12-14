"use client";

import React from "react";
import type { DashboardWorkspaceData } from "@/types";
import { OverviewView } from "./OverviewView";
import { SalesHistoryView } from "./SalesHistoryView";
import { InventoryView } from "./InventoryView";
import { RecipesView } from "./RecipesView";
import { SuppliersView } from "./SuppliersView";
import { PurchaseOrdersView } from "./PurchaseOrdersView";
import { PromotionsView } from "./PromotionsView";
import { OrdersView } from "./OrdersView";
import { ReportsView } from "./ReportsView";
import { UsersRolesView } from "./UsersRolesView";

interface ModuleDispatcherProps {
  activeViewId: string;
  workspace: DashboardWorkspaceData;
  onReturnToForecast: () => void;
}

export const ModuleDispatcher: React.FC<ModuleDispatcherProps> = ({
  activeViewId,
  workspace,
  onReturnToForecast,
}) => {
  switch (activeViewId) {
    case "overview":
      return (
        <OverviewView workspace={workspace} onGoToForecast={onReturnToForecast} />
      );
    case "sales":
      return <SalesHistoryView workspace={workspace} />;
    case "inventory":
      return <InventoryView workspace={workspace} />;
    case "recipes":
      return <RecipesView workspace={workspace} />;
    case "suppliers":
      return <SuppliersView workspace={workspace} />;
    case "purchaseOrders":
      return <PurchaseOrdersView workspace={workspace} />;
    case "promotions":
      return <PromotionsView workspace={workspace} />;
    case "orders":
      return <OrdersView workspace={workspace} />;
    case "reports":
      return <ReportsView workspace={workspace} />;
    case "users":
      return <UsersRolesView workspace={workspace} />;
    default:
      return null;
  }
};
