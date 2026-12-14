# Berry Blush — Supply Chain Planning & Order Management

Next.js + Supabase supply chain planner for Berry Blush Delight Cups (social-media order encoding, atomic BOM stock reservations, partial PO receiving, and 7-day rolling demand forecasts).

## Setup

1. Copy `.env.local.example` to `.env.local` and fill in your Supabase URL, publishable key, and service-role key (for seeding only).
2. Apply SQL migrations in `supabase/migrations/` (`0001_schema.sql`, `0002_rpc_and_rls.sql`, `0003_security_and_integrity_fixes.sql`), then run `supabase/seed.sql`.
3. Seed staff, supplier, and customer accounts:
   ```bash
   SEED_USER_PASSWORD="YourSecurePassword" npm run db:seed-users
   ```
4. Start the app:
   ```bash
   npm run dev
   ```

## Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
node --experimental-strip-types scripts/verify-scm.mjs
```
