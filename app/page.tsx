import React from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { loadDashboardWorkspace } from "@/lib/dashboardData";
import { DashboardClient } from "@/components/DashboardClient";

export default async function SupplyChainDashboardPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const workspace = await loadDashboardWorkspace(user);
  return <DashboardClient key={user.id} workspace={workspace} />;
}
