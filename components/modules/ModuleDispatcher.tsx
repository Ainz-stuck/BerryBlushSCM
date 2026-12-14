"use client";

import React from "react";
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
  onReturnToForecast: () => void;
}

export const ModuleDispatcher: React.FC<ModuleDispatcherProps> = ({
  activeViewId,
  onReturnToForecast,
}) => {
  switch (activeViewId) {
    case "overview":
      return <OverviewView onGoToForecast={onReturnToForecast} />;
    case "sales":
      return <SalesHistoryView />;
    case "inventory":
      return <InventoryView />;
    case "recipes":
      return <RecipesView />;
    case "suppliers":
      return <SuppliersView />;
    case "purchaseOrders":
      return <PurchaseOrdersView />;
    case "promotions":
      return <PromotionsView />;
    case "orders":
      return <OrdersView />;
    case "reports":
      return <ReportsView />;
    case "users":
      return <UsersRolesView />;
    default:
      return null;
  }
};

