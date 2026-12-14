-- ============================================================================
-- BERRY BLUSH SCM — 0002_rpc_and_rls.sql
-- Row-Level Security Policies & Atomic PL/pgSQL Transactions
-- ============================================================================

-- 1. Auth Helper Functions
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT r.name
  FROM public.users u
  JOIN public.roles r ON r.id = u.role_id
  WHERE u.id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_user_supplier_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT u.supplier_id
  FROM public.users u
  WHERE u.id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_internal_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT COALESCE(public.current_user_role(), '') IN (
    'Owner / Demand Planner',
    'Inventory Staff',
    'Purchasing Staff',
    'Order Staff',
    'Administrator'
  );
$$;

ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demand_forecasts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "authenticated_read_roles" ON public.roles;
CREATE POLICY "authenticated_read_roles" ON public.roles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "authenticated_read_products" ON public.products;
CREATE POLICY "authenticated_read_products" ON public.products FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "planners_manage_products" ON public.products;
CREATE POLICY "planners_manage_products" ON public.products FOR ALL TO authenticated
  USING (public.current_user_role() IN ('Owner / Demand Planner', 'Administrator'))
  WITH CHECK (public.current_user_role() IN ('Owner / Demand Planner', 'Administrator'));

DROP POLICY IF EXISTS "authenticated_read_recipes" ON public.recipes;
CREATE POLICY "authenticated_read_recipes" ON public.recipes FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "planners_manage_recipes" ON public.recipes;
CREATE POLICY "planners_manage_recipes" ON public.recipes FOR ALL TO authenticated
  USING (public.current_user_role() IN ('Owner / Demand Planner', 'Administrator'))
  WITH CHECK (public.current_user_role() IN ('Owner / Demand Planner', 'Administrator'));

DROP POLICY IF EXISTS "authenticated_read_promotions" ON public.promotions;
CREATE POLICY "authenticated_read_promotions" ON public.promotions FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "planners_manage_promotions" ON public.promotions;
CREATE POLICY "planners_manage_promotions" ON public.promotions FOR ALL TO authenticated
  USING (public.current_user_role() IN ('Owner / Demand Planner', 'Administrator'))
  WITH CHECK (public.current_user_role() IN ('Owner / Demand Planner', 'Administrator'));

DROP POLICY IF EXISTS "read_own_or_admin_users" ON public.users;
CREATE POLICY "read_own_or_admin_users" ON public.users FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_internal_staff());

DROP POLICY IF EXISTS "self_register_customer_profile" ON public.users;
CREATE POLICY "self_register_customer_profile" ON public.users FOR INSERT TO authenticated
  WITH CHECK (
    id = auth.uid()
    AND role_id = (SELECT id FROM public.roles WHERE name = 'Customer' LIMIT 1)
    AND supplier_id IS NULL
  );

DROP POLICY IF EXISTS "admin_manage_users" ON public.users;
CREATE POLICY "admin_manage_users" ON public.users FOR ALL TO authenticated
  USING (public.current_user_role() = 'Administrator')
  WITH CHECK (public.current_user_role() = 'Administrator');

-- Suppliers
DROP POLICY IF EXISTS "staff_or_own_supplier_read" ON public.suppliers;
CREATE POLICY "staff_or_own_supplier_read" ON public.suppliers FOR SELECT TO authenticated
  USING (public.is_internal_staff() OR id = public.current_user_supplier_id());

DROP POLICY IF EXISTS "purchasing_manage_suppliers" ON public.suppliers;
CREATE POLICY "purchasing_manage_suppliers" ON public.suppliers FOR ALL TO authenticated
  USING (public.current_user_role() IN ('Purchasing Staff', 'Owner / Demand Planner', 'Administrator'))
  WITH CHECK (public.current_user_role() IN ('Purchasing Staff', 'Owner / Demand Planner', 'Administrator'));

-- Materials
DROP POLICY IF EXISTS "staff_or_supplier_read_materials" ON public.materials;
CREATE POLICY "staff_or_supplier_read_materials" ON public.materials FOR SELECT TO authenticated
  USING (public.is_internal_staff() OR supplier_id = public.current_user_supplier_id());

DROP POLICY IF EXISTS "inventory_manage_materials" ON public.materials;
CREATE POLICY "inventory_manage_materials" ON public.materials FOR ALL TO authenticated
  USING (public.current_user_role() IN ('Inventory Staff', 'Owner / Demand Planner', 'Administrator'))
  WITH CHECK (public.current_user_role() IN ('Inventory Staff', 'Owner / Demand Planner', 'Administrator'));

-- Orders & Order Items
DROP POLICY IF EXISTS "staff_or_own_customer_read_orders" ON public.orders;
CREATE POLICY "staff_or_own_customer_read_orders" ON public.orders FOR SELECT TO authenticated
  USING (public.is_internal_staff() OR customer_user_id = auth.uid());

DROP POLICY IF EXISTS "staff_or_customer_insert_orders" ON public.orders;
CREATE POLICY "staff_or_customer_insert_orders" ON public.orders FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() IN ('Order Staff', 'Owner / Demand Planner', 'Administrator')
    OR (public.current_user_role() = 'Customer' AND customer_user_id = auth.uid() AND status = 'New')
  );

DROP POLICY IF EXISTS "order_staff_update_orders" ON public.orders;
CREATE POLICY "order_staff_update_orders" ON public.orders FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('Order Staff', 'Inventory Staff', 'Owner / Demand Planner', 'Administrator'))
  WITH CHECK (public.current_user_role() IN ('Order Staff', 'Inventory Staff', 'Owner / Demand Planner', 'Administrator'));

DROP POLICY IF EXISTS "staff_or_own_customer_read_order_items" ON public.order_items;
CREATE POLICY "staff_or_own_customer_read_order_items" ON public.order_items FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (public.is_internal_staff() OR o.customer_user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "staff_or_customer_insert_order_items" ON public.order_items;
CREATE POLICY "staff_or_customer_insert_order_items" ON public.order_items FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (
          public.current_user_role() IN ('Order Staff', 'Owner / Demand Planner', 'Administrator')
          OR (public.current_user_role() = 'Customer' AND o.customer_user_id = auth.uid())
        )
    )
  );

-- Purchase Orders & Items
DROP POLICY IF EXISTS "staff_or_supplier_read_pos" ON public.purchase_orders;
CREATE POLICY "staff_or_supplier_read_pos" ON public.purchase_orders FOR SELECT TO authenticated
  USING (public.is_internal_staff() OR supplier_id = public.current_user_supplier_id());

DROP POLICY IF EXISTS "purchasing_manage_pos" ON public.purchase_orders;
CREATE POLICY "purchasing_manage_pos" ON public.purchase_orders FOR ALL TO authenticated
  USING (public.current_user_role() IN ('Purchasing Staff', 'Owner / Demand Planner', 'Administrator'))
  WITH CHECK (public.current_user_role() IN ('Purchasing Staff', 'Owner / Demand Planner', 'Administrator'));

DROP POLICY IF EXISTS "staff_or_supplier_read_po_items" ON public.purchase_order_items;
CREATE POLICY "staff_or_supplier_read_po_items" ON public.purchase_order_items FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.purchase_orders po
      WHERE po.id = po_id
        AND (public.is_internal_staff() OR po.supplier_id = public.current_user_supplier_id())
    )
  );

DROP POLICY IF EXISTS "purchasing_manage_po_items" ON public.purchase_order_items;
CREATE POLICY "purchasing_manage_po_items" ON public.purchase_order_items FOR ALL TO authenticated
  USING (public.current_user_role() IN ('Purchasing Staff', 'Owner / Demand Planner', 'Administrator'))
  WITH CHECK (public.current_user_role() IN ('Purchasing Staff', 'Owner / Demand Planner', 'Administrator'));

-- Stock Movements & Demand Forecasts
DROP POLICY IF EXISTS "staff_read_stock_movements" ON public.stock_movements;
CREATE POLICY "staff_read_stock_movements" ON public.stock_movements FOR SELECT TO authenticated
  USING (public.is_internal_staff());

DROP POLICY IF EXISTS "staff_read_demand_forecasts" ON public.demand_forecasts;
CREATE POLICY "staff_read_demand_forecasts" ON public.demand_forecasts FOR SELECT TO authenticated
  USING (public.is_internal_staff());

-- ============================================================================
-- 4. Atomic PL/pgSQL Transaction RPCs
-- ============================================================================

CREATE OR REPLACE FUNCTION public.confirm_order_and_reserve(
  p_order_id UUID,
  p_deduct_immediately BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT := public.current_user_role();
  v_order public.orders%ROWTYPE;
  v_shortages JSONB := '[]'::JSONB;
  v_req RECORD;
  v_new_on_hand NUMERIC(12, 3);
  v_new_reserved NUMERIC(12, 3);
  v_target_status TEXT;
BEGIN
  IF v_role NOT IN ('Order Staff', 'Owner / Demand Planner', 'Administrator') THEN
    RAISE EXCEPTION 'Forbidden: role % cannot confirm orders', COALESCE(v_role, 'anonymous');
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_order.status NOT IN ('New', 'Pending Stock') THEN
    RAISE EXCEPTION 'Order % cannot be confirmed from status %', v_order.order_code, v_order.status;
  END IF;

  -- Check stock across all required recipe materials in locked deterministic order
  FOR v_req IN
    SELECT
      m.id AS material_id,
      m.name AS material_name,
      m.unit,
      m.on_hand_qty,
      m.reserved_qty,
      ROUND(SUM(oi.quantity * r.qty_per_cup)::numeric, 3) AS required_qty
    FROM public.order_items oi
    JOIN public.recipes r ON r.product_id = oi.product_id
    JOIN public.materials m ON m.id = r.material_id
    WHERE oi.order_id = p_order_id
    GROUP BY m.id, m.name, m.unit, m.on_hand_qty, m.reserved_qty
    ORDER BY m.id
    FOR UPDATE OF m
  LOOP
    IF (v_req.on_hand_qty - v_req.reserved_qty) < v_req.required_qty THEN
      v_shortages := v_shortages || jsonb_build_object(
        'material_id', v_req.material_id,
        'material_name', v_req.material_name,
        'unit', v_req.unit,
        'required', v_req.required_qty,
        'available', (v_req.on_hand_qty - v_req.reserved_qty),
        'short_by', ROUND((v_req.required_qty - (v_req.on_hand_qty - v_req.reserved_qty))::numeric, 3)
      );
    END IF;
  END LOOP;

  IF jsonb_array_length(v_shortages) > 0 THEN
    UPDATE public.orders
    SET status = 'Pending Stock',
        shortage_note = 'Insufficient available stock for recipe materials'
    WHERE id = p_order_id;

    RETURN jsonb_build_object('ok', false, 'status', 'Pending Stock', 'shortages', v_shortages);
  END IF;

  -- Sufficient stock: apply atomic reservation or direct production deduction
  v_target_status := CASE WHEN p_deduct_immediately THEN 'In Preparation' ELSE 'Confirmed' END;

  FOR v_req IN
    SELECT
      m.id AS material_id,
      m.on_hand_qty,
      m.reserved_qty,
      ROUND(SUM(oi.quantity * r.qty_per_cup)::numeric, 3) AS required_qty
    FROM public.order_items oi
    JOIN public.recipes r ON r.product_id = oi.product_id
    JOIN public.materials m ON m.id = r.material_id
    WHERE oi.order_id = p_order_id
    GROUP BY m.id, m.on_hand_qty, m.reserved_qty
    ORDER BY m.id
  LOOP
    IF p_deduct_immediately THEN
      v_new_on_hand := v_req.on_hand_qty - v_req.required_qty;
      v_new_reserved := v_req.reserved_qty;
    ELSE
      v_new_on_hand := v_req.on_hand_qty;
      v_new_reserved := v_req.reserved_qty + v_req.required_qty;
    END IF;

    UPDATE public.materials
    SET on_hand_qty = v_new_on_hand,
        reserved_qty = v_new_reserved
    WHERE id = v_req.material_id;

    INSERT INTO public.stock_movements (
      material_id, movement_type, qty_delta, on_hand_after, reserved_after,
      reference_type, reference_id, actor_user_id, note
    ) VALUES (
      v_req.material_id,
      CASE WHEN p_deduct_immediately THEN 'DEDUCT_PRODUCTION' ELSE 'RESERVE' END,
      -v_req.required_qty,
      v_new_on_hand,
      v_new_reserved,
      'order',
      p_order_id,
      auth.uid(),
      v_order.order_code || ' confirmed (' || v_target_status || ')'
    );
  END LOOP;

  UPDATE public.orders
  SET status = v_target_status,
      shortage_note = NULL
  WHERE id = p_order_id;

  RETURN jsonb_build_object('ok', true, 'status', v_target_status, 'shortages', '[]'::JSONB);
END;
$$;

CREATE OR REPLACE FUNCTION public.transition_order_status(
  p_order_id UUID,
  p_target_status TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT := public.current_user_role();
  v_order public.orders%ROWTYPE;
  v_req RECORD;
  v_new_on_hand NUMERIC(12, 3);
  v_new_reserved NUMERIC(12, 3);
BEGIN
  IF v_role NOT IN ('Order Staff', 'Inventory Staff', 'Owner / Demand Planner', 'Administrator') THEN
    RAISE EXCEPTION 'Forbidden: role % cannot update order status', COALESCE(v_role, 'anonymous');
  END IF;

  IF p_target_status NOT IN ('In Preparation', 'Ready for Pickup', 'Fulfilled', 'Cancelled') THEN
    RAISE EXCEPTION 'Invalid target status %', p_target_status;
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_order.status IN ('Fulfilled', 'Cancelled') THEN
    RAISE EXCEPTION 'Order % is already terminal (%)', v_order.order_code, v_order.status;
  END IF;

  IF p_target_status = 'Cancelled' THEN
    IF v_order.status = 'Confirmed' THEN
      FOR v_req IN
        SELECT m.id AS material_id, m.on_hand_qty, m.reserved_qty, ROUND(SUM(oi.quantity * r.qty_per_cup)::numeric, 3) AS req_qty
        FROM public.order_items oi
        JOIN public.recipes r ON r.product_id = oi.product_id
        JOIN public.materials m ON m.id = r.material_id
        WHERE oi.order_id = p_order_id
        GROUP BY m.id, m.on_hand_qty, m.reserved_qty
        ORDER BY m.id
        FOR UPDATE OF m
      LOOP
        v_new_reserved := GREATEST(0, v_req.reserved_qty - v_req.req_qty);
        UPDATE public.materials SET reserved_qty = v_new_reserved WHERE id = v_req.material_id;
        INSERT INTO public.stock_movements (
          material_id, movement_type, qty_delta, on_hand_after, reserved_after, reference_type, reference_id, actor_user_id, note
        ) VALUES (
          v_req.material_id, 'RELEASE', v_req.req_qty, v_req.on_hand_qty, v_new_reserved, 'order', p_order_id, auth.uid(),
          v_order.order_code || ' cancelled; reservation released'
        );
      END LOOP;
    END IF;

    UPDATE public.orders SET status = 'Cancelled' WHERE id = p_order_id;
    RETURN jsonb_build_object('ok', true, 'status', 'Cancelled');
  END IF;

  -- Moving Confirmed -> Production/Ready/Fulfilled deducts on-hand & releases reservation
  IF v_order.status = 'Confirmed' THEN
    FOR v_req IN
      SELECT m.id AS material_id, m.on_hand_qty, m.reserved_qty, ROUND(SUM(oi.quantity * r.qty_per_cup)::numeric, 3) AS req_qty
      FROM public.order_items oi
      JOIN public.recipes r ON r.product_id = oi.product_id
      JOIN public.materials m ON m.id = r.material_id
      WHERE oi.order_id = p_order_id
      GROUP BY m.id, m.on_hand_qty, m.reserved_qty
      ORDER BY m.id
      FOR UPDATE OF m
    LOOP
      v_new_on_hand := v_req.on_hand_qty - v_req.req_qty;
      v_new_reserved := GREATEST(0, v_req.reserved_qty - v_req.req_qty);
      IF v_new_on_hand < 0 THEN
        RAISE EXCEPTION 'Insufficient on-hand stock to start preparation for %', v_order.order_code;
      END IF;

      UPDATE public.materials
      SET on_hand_qty = v_new_on_hand,
          reserved_qty = v_new_reserved
      WHERE id = v_req.material_id;

      INSERT INTO public.stock_movements (
        material_id, movement_type, qty_delta, on_hand_after, reserved_after, reference_type, reference_id, actor_user_id, note
      ) VALUES (
        v_req.material_id, 'DEDUCT_PRODUCTION', -v_req.req_qty, v_new_on_hand, v_new_reserved, 'order', p_order_id, auth.uid(),
        v_order.order_code || ' deducted for production (' || p_target_status || ')'
      );
    END LOOP;
  ELSIF v_order.status IN ('New', 'Pending Stock') THEN
    RAISE EXCEPTION 'Confirm and reserve stock before advancing order %', v_order.order_code;
  END IF;

  UPDATE public.orders
  SET status = p_target_status,
      fulfilled_at = CASE WHEN p_target_status IN ('Ready for Pickup', 'Fulfilled') AND fulfilled_at IS NULL THEN now() ELSE fulfilled_at END
  WHERE id = p_order_id;

  RETURN jsonb_build_object('ok', true, 'status', p_target_status);
END;
$$;

CREATE OR REPLACE FUNCTION public.receive_purchase_order_partial(
  p_po_id UUID,
  p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT := public.current_user_role();
  v_po public.purchase_orders%ROWTYPE;
  v_entry JSONB;
  v_mat_id UUID;
  v_qty NUMERIC(12, 3);
  v_poi public.purchase_order_items%ROWTYPE;
  v_mat public.materials%ROWTYPE;
  v_remaining NUMERIC(12, 3);
  v_new_status TEXT;
  v_received_any BOOLEAN := false;
BEGIN
  IF v_role NOT IN ('Purchasing Staff', 'Inventory Staff', 'Owner / Demand Planner', 'Administrator') THEN
    RAISE EXCEPTION 'Forbidden: role % cannot receive purchase orders', COALESCE(v_role, 'anonymous');
  END IF;

  SELECT * INTO v_po FROM public.purchase_orders WHERE id = p_po_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Purchase order not found';
  END IF;

  IF v_po.status IN ('Completed', 'Cancelled', 'Pending Approval') THEN
    RAISE EXCEPTION 'PO % in status % cannot receive items', v_po.po_number, v_po.status;
  END IF;

  FOR v_entry IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_mat_id := (v_entry->>'material_id')::UUID;
    v_qty := ROUND((v_entry->>'receive_qty')::NUMERIC, 3);
    IF v_qty IS NULL OR v_qty <= 0 THEN
      CONTINUE;
    END IF;

    SELECT * INTO v_poi
    FROM public.purchase_order_items
    WHERE po_id = p_po_id AND material_id = v_mat_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Material % not found on PO %', v_mat_id, v_po.po_number;
    END IF;

    IF (v_poi.received_qty + v_qty) > v_poi.ordered_qty THEN
      RAISE EXCEPTION 'Receive quantity (%) exceeds remaining ordered quantity (%)', v_qty, (v_poi.ordered_qty - v_poi.received_qty);
    END IF;

    SELECT * INTO v_mat FROM public.materials WHERE id = v_mat_id FOR UPDATE;

    UPDATE public.purchase_order_items
    SET received_qty = received_qty + v_qty
    WHERE id = v_poi.id;

    UPDATE public.materials
    SET on_hand_qty = on_hand_qty + v_qty
    WHERE id = v_mat_id;

    INSERT INTO public.stock_movements (
      material_id, movement_type, qty_delta, on_hand_after, reserved_after, reference_type, reference_id, actor_user_id, note
    ) VALUES (
      v_mat_id, 'RECEIPT_PO', v_qty, v_mat.on_hand_qty + v_qty, v_mat.reserved_qty, 'purchase_order', p_po_id, auth.uid(),
      v_po.po_number || ' receipt (+' || v_qty || ' ' || v_mat.unit || ')'
    );

    v_received_any := true;
  END LOOP;

  IF NOT v_received_any THEN
    RAISE EXCEPTION 'Enter at least one positive delivery quantity';
  END IF;

  SELECT COALESCE(SUM(ordered_qty - received_qty), 0) INTO v_remaining
  FROM public.purchase_order_items
  WHERE po_id = p_po_id;

  v_new_status := CASE WHEN v_remaining <= 0 THEN 'Completed' ELSE 'Partially Received' END;

  UPDATE public.purchase_orders SET status = v_new_status WHERE id = p_po_id;

  RETURN jsonb_build_object('ok', true, 'status', v_new_status, 'remaining_qty', v_remaining);
END;
$$;

CREATE OR REPLACE FUNCTION public.supplier_acknowledge_po(
  p_po_id UUID,
  p_expected_delivery DATE DEFAULT NULL,
  p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT := public.current_user_role();
  v_sup_id UUID := public.current_user_supplier_id();
  v_po public.purchase_orders%ROWTYPE;
BEGIN
  SELECT * INTO v_po FROM public.purchase_orders WHERE id = p_po_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Purchase order not found';
  END IF;

  IF v_role = 'Supplier' THEN
    IF v_sup_id IS NULL OR v_po.supplier_id <> v_sup_id THEN
      RAISE EXCEPTION 'Forbidden: PO belongs to another supplier';
    END IF;
  ELSIF v_role NOT IN ('Purchasing Staff', 'Owner / Demand Planner', 'Administrator') THEN
    RAISE EXCEPTION 'Forbidden: role % cannot dispatch POs', COALESCE(v_role, 'anonymous');
  END IF;

  IF v_po.status NOT IN ('Approved', 'Dispatched') THEN
    RAISE EXCEPTION 'Only Approved POs can be marked Dispatched';
  END IF;

  UPDATE public.purchase_orders
  SET status = 'Dispatched',
      expected_delivery = COALESCE(p_expected_delivery, expected_delivery),
      notes = COALESCE(NULLIF(trim(p_note), ''), notes)
  WHERE id = p_po_id;

  RETURN jsonb_build_object('ok', true, 'status', 'Dispatched');
END;
$$;

CREATE OR REPLACE FUNCTION public.adjust_material_stock(
  p_material_id UUID,
  p_qty_delta NUMERIC,
  p_movement_type TEXT,
  p_note TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT := public.current_user_role();
  v_mat public.materials%ROWTYPE;
  v_new_on_hand NUMERIC(12, 3);
BEGIN
  IF v_role NOT IN ('Inventory Staff', 'Owner / Demand Planner', 'Administrator') THEN
    RAISE EXCEPTION 'Forbidden: role % cannot adjust inventory', COALESCE(v_role, 'anonymous');
  END IF;

  IF p_movement_type NOT IN ('ADJUSTMENT', 'SPOILAGE') THEN
    RAISE EXCEPTION 'Invalid adjustment type %', p_movement_type;
  END IF;

  IF p_qty_delta = 0 THEN
    RAISE EXCEPTION 'Quantity change cannot be zero';
  END IF;

  SELECT * INTO v_mat FROM public.materials WHERE id = p_material_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Material not found';
  END IF;

  v_new_on_hand := v_mat.on_hand_qty + p_qty_delta;
  IF v_new_on_hand < v_mat.reserved_qty THEN
    RAISE EXCEPTION 'Cannot reduce on-hand (%) below active reserved quantity (%)', v_new_on_hand, v_mat.reserved_qty;
  END IF;

  UPDATE public.materials
  SET on_hand_qty = v_new_on_hand
  WHERE id = p_material_id;

  INSERT INTO public.stock_movements (
    material_id, movement_type, qty_delta, on_hand_after, reserved_after, reference_type, reference_id, actor_user_id, note
  ) VALUES (
    p_material_id, p_movement_type, p_qty_delta, v_new_on_hand, v_mat.reserved_qty, 'manual_audit', p_material_id, auth.uid(),
    COALESCE(NULLIF(trim(p_note), ''), 'Inventory adjustment logged')
  );

  RETURN jsonb_build_object('ok', true, 'on_hand_qty', v_new_on_hand);
END;
$$;

CREATE OR REPLACE FUNCTION public.recompute_demand_forecasts(
  p_promo_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_operating_days INT;
  v_multiplier NUMERIC(5, 2) := 1.00;
  v_confidence TEXT;
  v_prod RECORD;
  v_last_7d INT;
  v_daily_avg NUMERIC(10, 2);
  v_pred_7d INT;
  v_adj_7d INT;
  v_target_product_id UUID := NULL;
BEGIN
  -- Count distinct operating days across trailing 7 days from valid completed orders (Cancelled excluded)
  SELECT COUNT(DISTINCT DATE(COALESCE(fulfilled_at, created_at))) INTO v_operating_days
  FROM public.orders
  WHERE status IN ('Ready for Pickup', 'Fulfilled')
    AND COALESCE(fulfilled_at, created_at) >= (CURRENT_DATE - INTERVAL '6 days');

  v_confidence := CASE
    WHEN v_operating_days >= 7 THEN 'Verified 7-Day Window'
    ELSE 'Provisional / Low Confidence'
  END;

  IF p_promo_id IS NOT NULL THEN
    SELECT surge_multiplier, target_product_id INTO v_multiplier, v_target_product_id
    FROM public.promotions
    WHERE id = p_promo_id;
    v_multiplier := COALESCE(v_multiplier, 1.00);
  END IF;

  FOR v_prod IN SELECT id FROM public.products WHERE is_active = true
  LOOP
    SELECT COALESCE(SUM(oi.quantity), 0)::INT INTO v_last_7d
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    WHERE oi.product_id = v_prod.id
      AND o.status IN ('Ready for Pickup', 'Fulfilled')
      AND COALESCE(o.fulfilled_at, o.created_at) >= (CURRENT_DATE - INTERVAL '6 days');

    v_daily_avg := ROUND((v_last_7d::NUMERIC / 7.0), 2);
    v_pred_7d := ROUND(v_daily_avg * 7.0)::INT;

    IF p_promo_id IS NOT NULL AND (v_target_product_id IS NULL OR v_target_product_id = v_prod.id) THEN
      v_adj_7d := CEIL(v_pred_7d * v_multiplier)::INT;
    ELSE
      v_adj_7d := v_pred_7d;
    END IF;

    INSERT INTO public.demand_forecasts (
      product_id, forecast_date, operating_days_count, last_7d_units, daily_moving_avg,
      next_7d_predicted_units, promo_id, adjusted_7d_units, confidence_status, computed_at
    ) VALUES (
      v_prod.id, CURRENT_DATE, v_operating_days, v_last_7d, v_daily_avg,
      v_pred_7d, p_promo_id, v_adj_7d, v_confidence, now()
    )
    ON CONFLICT (product_id, forecast_date) DO UPDATE
    SET operating_days_count = EXCLUDED.operating_days_count,
        last_7d_units = EXCLUDED.last_7d_units,
        daily_moving_avg = EXCLUDED.daily_moving_avg,
        next_7d_predicted_units = EXCLUDED.next_7d_predicted_units,
        promo_id = EXCLUDED.promo_id,
        adjusted_7d_units = EXCLUDED.adjusted_7d_units,
        confidence_status = EXCLUDED.confidence_status,
        computed_at = now();
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'operating_days', v_operating_days,
    'confidence_status', v_confidence,
    'multiplier', v_multiplier
  );
END;
$$;
