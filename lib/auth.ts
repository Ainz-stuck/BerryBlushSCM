import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { AuthenticatedUser, StaffRoleType } from "@/types";

export const getAuthenticatedUser = cache(
  async (): Promise<AuthenticatedUser | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("id, full_name, username, email, supplier_id, department, status, roles(name)")
    .eq("id", user.id)
    .maybeSingle();

  if (profile) {
    if (profile.status === "Inactive") return null;
    const roleJoin = Array.isArray(profile.roles)
      ? profile.roles[0]
      : profile.roles;
    return {
      id: profile.id,
      fullName: profile.full_name,
      username: profile.username,
      email: profile.email,
      role: ((roleJoin as { name?: string } | null)?.name ??
        "Customer") as StaffRoleType,
      supplierId: profile.supplier_id ?? null,
      department: profile.department,
    };
  }

  // Provision initial Customer profile on first sign-in for newly registered self-signup users
  const { data: customerRole } = await supabase
    .from("roles")
    .select("id")
    .eq("name", "Customer")
    .single();

  if (!customerRole) return null;

  const email = user.email ?? `${user.id}@berryblush.local`;
  const fullName =
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name.trim()) ||
    email.split("@")[0];
  const username = `${email.split("@")[0].replace(/[^a-zA-Z0-9._-]/g, "")}_${user.id.slice(0, 8)}`;

  const { error: insertErr } = await supabase.from("users").insert({
    id: user.id,
    full_name: fullName,
    username,
    email,
    role_id: customerRole.id,
    department: "Customer Portal",
    status: "Active",
  });

  if (insertErr) return null;

  return {
    id: user.id,
    fullName,
    username,
    email,
    role: "Customer",
    supplierId: null,
    department: "Customer Portal",
  };
});

export async function requireRole(
  allowedRoles: readonly StaffRoleType[]
): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error("Unauthorized: please sign in.");
  }
  if (!allowedRoles.includes(user.role)) {
    throw new Error(`Forbidden: role "${user.role}" cannot perform this action.`);
  }
  return user;
}

export const INTERNAL_STAFF_ROLES: readonly StaffRoleType[] = [
  "Owner / Demand Planner",
  "Inventory Staff",
  "Purchasing Staff",
  "Order Staff",
  "Administrator",
];
