/**
 * Offline/CLI Supabase Auth User Seeder (Zero passwords embedded in React UI).
 * Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local
 * Run: SEED_USER_PASSWORD="YourSecurePass123!" node scripts/seed-users.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.SEED_USER_PASSWORD;

if (!url || !serviceKey || !password) {
  console.error(
    "Missing env vars. Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SEED_USER_PASSWORD."
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const ACCOUNTS = [
  {
    email: "owner@berryblush.local",
    full_name: "Katrina Villanueva",
    username: "katrina.v",
    invited_role: "Owner / Demand Planner",
    department: "Executive & Planning",
  },
  {
    email: "inventory@berryblush.local",
    full_name: "Rafael Mendoza",
    username: "rafael.m",
    invited_role: "Inventory Staff",
    department: "Warehouse & Kitchen",
  },
  {
    email: "purchasing@berryblush.local",
    full_name: "Beatriz Lim",
    username: "beatriz.l",
    invited_role: "Purchasing Staff",
    department: "Procurement & Vendor Ops",
  },
  {
    email: "orders@berryblush.local",
    full_name: "Joshua De Vera",
    username: "joshua.d",
    invited_role: "Order Staff",
    department: "Social Sales & Fulfillment",
  },
  {
    email: "admin@berryblush.local",
    full_name: "System Administrator",
    username: "sysadmin",
    invited_role: "Administrator",
    department: "IT Governance",
  },
  {
    email: "supplier@valleydairy.local",
    full_name: "Elena Santos (Valley Dairy)",
    username: "supplier.dairy",
    invited_role: "Supplier",
    supplier_id: "11111111-1111-4111-8111-111111111101",
    department: "External Vendor",
  },
  {
    email: "customer@berryblush.local",
    full_name: "Jessica Alcantara",
    username: "jessica.a",
    invited_role: "Customer",
    department: "Customer Portal",
  },
];

for (const acc of ACCOUNTS) {
  const { data: existing } = await supabase
    .from("users")
    .select("id")
    .eq("email", acc.email)
    .maybeSingle();

  if (existing) {
    console.log(`Already exists: ${acc.email} (${acc.invited_role})`);
    continue;
  }

  const { error } = await supabase.auth.admin.createUser({
    email: acc.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: acc.full_name },
    app_metadata: {
      invited_role: acc.invited_role,
      username: acc.username,
      department: acc.department,
      ...(acc.supplier_id ? { supplier_id: acc.supplier_id } : {}),
    },
  });

  if (error) {
    console.error(`Failed ${acc.email}:`, error.message);
  } else {
    console.log(`Created ${acc.email} -> ${acc.invited_role}`);
  }
}
