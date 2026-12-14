-- ============================================================================
-- BERRY BLUSH SCM — 0001_schema.sql
-- Normalized PostgreSQL 17 Schema with PKs, FKs & Integrity Constraints
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Roles
CREATE TABLE IF NOT EXISTS public.roles (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  scope_description TEXT NOT NULL
);

-- 2. Suppliers
CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_name TEXT NOT NULL CHECK (char_length(trim(vendor_name)) > 0),
  category TEXT NOT NULL CHECK (category IN ('Dairy & Creams', 'Bakery Ingredients', 'Fruit & Compotes', 'Cup Packaging')),
  contact_person TEXT NOT NULL CHECK (char_length(trim(contact_person)) > 0),
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  lead_time_days INT NOT NULL CHECK (lead_time_days >= 0),
  minimum_order_qty NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (minimum_order_qty >= 0),
  unit TEXT NOT NULL DEFAULT 'units',
  reliability_score NUMERIC(5, 2) NOT NULL DEFAULT 95.00 CHECK (reliability_score >= 0 AND reliability_score <= 100),
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Preferred', 'Active', 'Backup')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Users (1:1 profile anchored to Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) > 0),
  username TEXT NOT NULL UNIQUE CHECK (char_length(trim(username)) > 0),
  email TEXT NOT NULL UNIQUE,
  role_id INT NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  department TEXT NOT NULL DEFAULT 'External',
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'On Shift', 'Away', 'Inactive')),
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Products (Berry Blush Dessert Cup Variants)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE CHECK (char_length(trim(sku)) > 0),
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  variant TEXT NOT NULL,
  cup_size TEXT NOT NULL,
  category_tag TEXT NOT NULL DEFAULT 'Dessert Cup',
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Materials / Inventory Balances
CREATE TABLE IF NOT EXISTS public.materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE CHECK (char_length(trim(sku)) > 0),
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  category TEXT NOT NULL CHECK (category IN ('Ingredients', 'Packaging', 'Finished Goods')),
  unit TEXT NOT NULL CHECK (char_length(trim(unit)) > 0),
  on_hand_qty NUMERIC(12, 3) NOT NULL DEFAULT 0 CHECK (on_hand_qty >= 0),
  reserved_qty NUMERIC(12, 3) NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0 AND reserved_qty <= on_hand_qty),
  reorder_point NUMERIC(12, 3) NOT NULL DEFAULT 0 CHECK (reorder_point >= 0),
  max_capacity NUMERIC(12, 3) NOT NULL CHECK (max_capacity > 0),
  unit_cost NUMERIC(10, 4) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
  shelf_life_days INT CHECK (shelf_life_days IS NULL OR shelf_life_days > 0),
  expiry_date DATE,
  batch_number TEXT,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  is_slow_moving BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Recipes (Per-Cup Bill of Materials)
CREATE TABLE IF NOT EXISTS public.recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  material_id UUID NOT NULL REFERENCES public.materials(id) ON DELETE RESTRICT,
  qty_per_cup NUMERIC(12, 4) NOT NULL CHECK (qty_per_cup > 0),
  notes TEXT,
  UNIQUE (product_id, material_id)
);

-- 7. Customer Orders & Line Items
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE,
  customer_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL CHECK (char_length(trim(customer_name)) > 0),
  channel TEXT NOT NULL CHECK (channel IN ('Instagram', 'TikTok', 'Facebook', 'Direct Phone', 'Customer Portal')),
  scheduled_pickup TEXT,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Pending Stock', 'Confirmed', 'In Preparation', 'Ready for Pickup', 'Fulfilled', 'Cancelled')),
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  shortage_note TEXT,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  fulfilled_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0)
);

-- 8. Purchase Orders & Line Items
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_number TEXT NOT NULL UNIQUE,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'Pending Approval' CHECK (status IN ('Pending Approval', 'Approved', 'Dispatched', 'Partially Received', 'Completed', 'Cancelled')),
  order_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_delivery DATE,
  total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_cost >= 0),
  authorized_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.purchase_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  material_id UUID NOT NULL REFERENCES public.materials(id) ON DELETE RESTRICT,
  ordered_qty NUMERIC(12, 3) NOT NULL CHECK (ordered_qty > 0),
  received_qty NUMERIC(12, 3) NOT NULL DEFAULT 0 CHECK (received_qty >= 0 AND received_qty <= ordered_qty),
  unit_cost NUMERIC(10, 4) NOT NULL CHECK (unit_cost >= 0),
  UNIQUE (po_id, material_id)
);

-- 9. Stock Movements Audit Ledger
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id UUID NOT NULL REFERENCES public.materials(id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('RESERVE', 'RELEASE', 'DEDUCT_PRODUCTION', 'RECEIPT_PO', 'ADJUSTMENT', 'SPOILAGE')),
  qty_delta NUMERIC(12, 3) NOT NULL,
  on_hand_after NUMERIC(12, 3) NOT NULL CHECK (on_hand_after >= 0),
  reserved_after NUMERIC(12, 3) NOT NULL CHECK (reserved_after >= 0),
  reference_type TEXT,
  reference_id UUID,
  actor_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Promotions & School/Holiday Calendar Overrides
CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name TEXT NOT NULL CHECK (char_length(trim(event_name)) > 0),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL CHECK (end_date >= start_date),
  surge_multiplier NUMERIC(5, 2) NOT NULL DEFAULT 1.00 CHECK (surge_multiplier >= 0.50 AND surge_multiplier <= 5.00),
  target_product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Upcoming', 'Active', 'Archived')),
  approved_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Demand Forecasts Snapshot Table (7-Day Moving Average Engine)
CREATE TABLE IF NOT EXISTS public.demand_forecasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  forecast_date DATE NOT NULL DEFAULT CURRENT_DATE,
  operating_days_count INT NOT NULL DEFAULT 0 CHECK (operating_days_count >= 0),
  last_7d_units INT NOT NULL DEFAULT 0 CHECK (last_7d_units >= 0),
  daily_moving_avg NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (daily_moving_avg >= 0),
  next_7d_predicted_units INT NOT NULL DEFAULT 0 CHECK (next_7d_predicted_units >= 0),
  promo_id UUID REFERENCES public.promotions(id) ON DELETE SET NULL,
  adjusted_7d_units INT NOT NULL DEFAULT 0 CHECK (adjusted_7d_units >= 0),
  confidence_status TEXT NOT NULL CHECK (confidence_status IN ('Verified 7-Day Window', 'Provisional / Low Confidence')),
  computed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (product_id, forecast_date)
);

CREATE INDEX IF NOT EXISTS idx_orders_status_created ON public.orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_movements_mat ON public.stock_movements(material_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_po_supplier ON public.purchase_orders(supplier_id, status);
