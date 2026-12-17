# Berry Blush — Supply Chain Planning & Order Management

Next.js 16 + Supabase PostgreSQL 17 supply chain and order management system for **Berry Blush Delight Cups** (social-media order encoding, atomic recipe BOM stock reservations/deductions, partial PO receiving, and 7-day rolling demand forecasts).

## Setup & Database Reset

1. Copy `.env.local.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(local CLI user seeding only; never exposed to the browser)*
2. Apply all SQL migrations in numeric order (`supabase/migrations/0001_schema.sql` through `0009_rls_stock_guard_and_planning_fixes.sql`), then run `supabase/seed.sql`.
3. Seed all 7 role accounts (zero passwords embedded in UI code):
   ```bash
   SEED_USER_PASSWORD="YourDemoPassword" npm run db:seed-users
   ```
4. Start the app:
   ```bash
   npm run dev
   ```

## Offline Local Contingency (Docker + Supabase CLI)

`supabase/config.toml` is configured for local PostgreSQL 17:
```bash
npx supabase start
npx supabase db reset
```
Then point `.env.local` to the local Supabase API URL (`http://127.0.0.1:54321`) and local keys printed by `supabase status`, and run `npm run db:seed-users`.

## Prepared Demo Accounts (Synthetic Data Only)

All seeded accounts share the password you passed to `SEED_USER_PASSWORD` when running `npm run db:seed-users`:

| Role | Email | Scope |
| --- | --- | --- |
| Owner / Demand Planner | `owner@berryblush.local` | Forecasts, promo overrides, PO approval, full planning |
| Inventory Staff | `inventory@berryblush.local` | Materials CRUD, stock adjustments/spoilage, PO receiving |
| Purchasing Staff | `purchasing@berryblush.local` | Suppliers CRUD, advisory & manual POs, receiving |
| Order Staff | `orders@berryblush.local` | Order encoding, BOM reserve/deduct, fulfillment |
| Administrator | `admin@berryblush.local` | Users & Roles RBAC governance + full access |
| Supplier | `supplier@valleydairy.local` | Supplier-scoped POs & dispatch ETA confirmations |
| Customer | `customer@berryblush.local` | Customer portal order placement & own order history |

## Verification Checks

```bash
node --experimental-strip-types scripts/verify-scm.mjs
node scripts/verify-db-rpc.mjs
npx tsc --noEmit
npm run lint
npm run build
```
