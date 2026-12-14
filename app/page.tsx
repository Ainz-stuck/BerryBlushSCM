import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { loadDashboardWorkspace } from "@/lib/dashboardData";
import { DashboardClient } from "@/components/DashboardClient";

async function AuthenticatedWorkspace() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const workspace = await loadDashboardWorkspace(user);
  return <DashboardClient key={user.id} workspace={workspace} />;
}

export default function SupplyChainDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="login-shell">
          <div className="bezel-shell">
            <div className="bezel-core" style={{ padding: "24px 32px" }}>
              Loading Berry Blush Supply Chain Workspace...
            </div>
          </div>
        </div>
      }
    >
      <AuthenticatedWorkspace />
    </Suspense>
  );
}
