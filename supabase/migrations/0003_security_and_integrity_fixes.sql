-- ============================================================================
-- BERRY BLUSH SCM — 0003_security_and_integrity_fixes.sql
-- Hardens RLS, inactive-user enforcement, atomic order/PO creation,
-- timezone-safe forecasts, promo preservation, and audit FK integrity.
-- ============================================================================

-- 1. Enforce active status in auth helper functions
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
    AND u.status <> 'Inactive'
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
    AND u.status <> 'Inactive'
  LIMIT 1;
$$;

-- 2. Prevent cascading deletion of immutable stock audit history
ALTER TABLE public.stock_movements
  DROP CONSTRAINT IF EXISTS stock_movements_material_id_fkey;
ALTER TABLE public.stock_movements
  ADD CONSTRAINT stock_movements_material_id_fkey
  FOREIGN KEY (material_id) REFERENCES public.materials(id) ON DELETE RESTRICT;

-- 3. Tighten RLS policies for orders, order_items, and purchase_orders
DROP POLICY IF EXISTS "staff_or_customer_insert_orders" ON public.orders;
CREATE POLICY "staff_insert_orders" ON public.orders FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('Order Staff', 'Owner / Demand Planner', 'Administrator'));

DROP POLICY IF EXISTS "staff_or_customer_insert_order_items" ON public.order_items;
CREATE POLICY "staff_insert_order_items" ON public.order_items FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('Order Staff', 'Owner / Demand Planner', 'Administrator'));

DROP POLICY IF EXISTS "purchasing_manage_pos" ON public.purchase_orders;
DROP POLICY IF EXISTS "planners_manage_pos" ON public.purchase_orders;
CREATE POLICY "planners_manage_pos" ON public.purchase_orders FOR ALL TO authenticated
  USING (public.current_user_role() IN ('Owner / Demand Planner', 'Administrator'))
  WITH CHECK (public.current_user_role() IN ('Owner / Demand Planner', 'Administrator'));

DROP POLICY IF EXISTS "purchasing_insert_pending_pos" ON public.purchase_orders;
CREATE POLICY "purchasing_insert_pending_pos" ON public.purchase_orders FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() = 'Purchasing Staff'
    AND status = 'Pending Approval'
    AND authorized_by IS NULL
  );

DROP POLICY IF EXISTS "purchasing_update_pending_pos" ON public.purchase_orders;
CREATE POLICY "purchasing_update_pending_pos" ON public.purchase_orders FOR UPDATE TO authenticated
  USING (
    public.current_user_role() = 'Purchasing Staff'
    AND status IN ('Pending Approval', 'Approved', 'Dispatched')
  )
  WITH CHECK (
    public.current_user_role() = 'Purchasing Staff'
    AND status IN ('Pending Approval', 'Dispatched', 'Cancelled')
  );

-- 4. Sequential identifiers (no low-entropy random collisions)
CREATE SEQUENCE IF NOT EXISTS public.order_code_seq START WITH 1000 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.po_number_seq START WITH 100 INCREMENT BY 1;

-- 5. Atomic order creation RPC (server-trusted pricing & customer scoping)
CREATE OR REPLACE FUNCTION public.create_order(
  p_customer_name TEXT,
  p_channel TEXT,
  p_scheduled_pickup TEXT,
  p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT := public.current_user_role();
  v_user_name TEXT;
  v_customer_name TEXT;
  v_channel TEXT;
  v_order_code TEXT;
  v_order_id UUID;
  v_total NUMERIC(12, 2) := 0;
  v_entry JSONB;
  v_product_id UUID;
  v_qty INT;
  v_unit_price NUMERIC(10, 2);
  v_count INT := 0;
BEGIN
  IF v_role NOT IN ('Customer', 'Order Staff', 'Owner / Demand Planner', 'Administrator') THEN
    RAISE EXCEPTION 'Forbidden: role % cannot create orders', COALESCE(v_role, 'anonymous');
  END IF;

  IF p_scheduled_pickup IS NULL OR char_length(trim(p_scheduled_pickup)) = 0 THEN
    RAISE EXCEPTION 'Pickup / delivery schedule is required.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Add at least one dessert cup product to the order.';
  END IF;

  IF v_role = 'Customer' THEN
    SELECT full_name INTO v_user_name FROM public.users WHERE id = auth.uid();
    v_customer_name := COALESCE(NULLIF(trim(v_user_name), ''), 'Customer');
    v_channel := 'Customer Portal';
  ELSE
    IF p_customer_name IS NULL OR char_length(trim(p_customer_name)) = 0 THEN
      RAISE EXCEPTION 'Customer name is required.';
    END IF;
    v_customer_name := trim(p_customer_name);
    IF p_channel NOT IN ('Instagram', 'TikTok', 'Facebook', 'Direct Phone', 'Customer Portal') THEN
      RAISE EXCEPTION 'Invalid channel %', COALESCE(p_channel, 'NULL');
    END IF;
    v_channel := p_channel;
  END IF;

  v_order_code := 'ORD-BB-' || nextval('public.order_code_seq')::TEXT;

  INSERT INTO public.orders (
    order_code, customer_user_id, customer_name, channel, scheduled_pickup,
    status, total_amount, created_by
  ) VALUES (
    v_order_code,
    CASE WHEN v_role = 'Customer' THEN auth.uid() ELSE NULL END,
    v_customer_name,
    v_channel,
    trim(p_scheduled_pickup),
    'New',
    0,
    auth.uid()
  )
  RETURNING id INTO v_order_id;

  FOR v_entry IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_entry->>'product_id')::UUID;
    v_qty := (v_entry->>'quantity')::INT;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Quantity must be greater than 0.';
    END IF;

    SELECT unit_price INTO v_unit_price
    FROM public.products
    WHERE id = v_product_id AND is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Selected product is unavailable.';
    END IF;

    INSERT INTO public.order_items (order_id, product_id, quantity, unit_price)
    VALUES (v_order_id, v_product_id, v_qty, v_unit_price);

    v_total := v_total + (v_unit_price * v_qty);
    v_count := v_count + 1;
  END LOOP;

  IF v_count = 0 THEN
    RAISE EXCEPTION 'Add at least one dessert cup product to the order.';
  END IF;

  UPDATE public.orders
  SET total_amount = ROUND(v_total, 2)
  WHERE id = v_order_id;

  RETURN jsonb_build_object('ok', true, 'order_code', v_order_code, 'order_id', v_order_id);
END;
$$;

-- 6. Atomic Purchase Order creation RPC
CREATE OR REPLACE FUNCTION public.create_purchase_order(
  p_supplier_id UUID,
  p_expected_delivery DATE,
  p_notes TEXT,
  p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT := public.current_user_role();
  v_status TEXT;
  v_po_number TEXT;
  v_po_id UUID;
  v_total NUMERIC(12, 2) := 0;
  v_entry JSONB;
  v_mat_id UUID;
  v_qty NUMERIC(12, 3);
  v_unit_cost NUMERIC(10, 4);
  v_year TEXT;
BEGIN
  IF v_role NOT IN ('Purchasing Staff', 'Owner / Demand Planner', 'Administrator') THEN
    RAISE EXCEPTION 'Forbidden: role % cannot create purchase orders', COALESCE(v_role, 'anonymous');
  END IF;

  IF p_expected_delivery IS NULL THEN
    RAISE EXCEPTION 'Expected delivery date is required.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Add at least one material line to the purchase order.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.suppliers WHERE id = p_supplier_id) THEN
    RAISE EXCEPTION 'Supplier not found.';
  END IF;

  v_status := CASE
    WHEN v_role IN ('Owner / Demand Planner', 'Administrator') THEN 'Approved'
    ELSE 'Pending Approval'
  END;
  v_year := to_char((now() AT TIME ZONE 'Asia/Manila')::DATE, 'YYYY');
  v_po_number := 'PO-' || v_year || '-' || LPAD(nextval('public.po_number_seq')::TEXT, 3, '0');

  INSERT INTO public.purchase_orders (
    po_number, supplier_id, status, expected_delivery, total_cost, authorized_by, notes
  ) VALUES (
    v_po_number,
    p_supplier_id,
    v_status,
    p_expected_delivery,
    0,
    CASE WHEN v_status = 'Approved' THEN auth.uid() ELSE NULL END,
    NULLIF(trim(p_notes), '')
  )
  RETURNING id INTO v_po_id;

  FOR v_entry IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_mat_id := (v_entry->>'material_id')::UUID;
    v_qty := ROUND((v_entry->>'ordered_qty')::NUMERIC, 3);
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Order quantity must be greater than 0.';
    END IF;

    SELECT unit_cost INTO v_unit_cost FROM public.materials WHERE id = v_mat_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Material not found.';
    END IF;

    INSERT INTO public.purchase_order_items (po_id, material_id, ordered_qty, unit_cost)
    VALUES (v_po_id, v_mat_id, v_qty, v_unit_cost);

    v_total := v_total + (v_unit_cost * v_qty);
  END LOOP;

  UPDATE public.purchase_orders
  SET total_cost = ROUND(v_total, 2)
  WHERE id = v_po_id;

  RETURN jsonb_build_object('ok', true, 'po_number', v_po_number, 'status', v_status);
END;
$$;

-- 7. Fix transition_order_status: use recorded RESERVE ledger rows + Fulfilled-only timestamp + production cancel guard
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
  v_has_reserves BOOLEAN := false;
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
    IF v_order.status IN ('In Preparation', 'Ready for Pickup') THEN
      RAISE EXCEPTION 'Order % has already deducted ingredients (%); log Spoilage/Adjustment if discarded.', v_order.order_code, v_order.status;
    END IF;

    IF v_order.status = 'Confirmed' THEN
      SELECT EXISTS (
        SELECT 1 FROM public.stock_movements
        WHERE reference_type = 'order' AND reference_id = p_order_id AND movement_type = 'RESERVE'
      ) INTO v_has_reserves;

      FOR v_req IN
        SELECT
          m.id AS material_id,
          m.on_hand_qty,
          m.reserved_qty,
          CASE
            WHEN v_has_reserves THEN COALESCE((
              SELECT ROUND(SUM(ABS(sm.qty_delta))::numeric, 3)
              FROM public.stock_movements sm
              WHERE sm.reference_type = 'order'
                AND sm.reference_id = p_order_id
                AND sm.movement_type = 'RESERVE'
                AND sm.material_id = m.id
            ), 0)
            ELSE ROUND(SUM(oi.quantity * r.qty_per_cup)::numeric, 3)
          END AS req_qty
        FROM public.materials m
        LEFT JOIN public.order_items oi ON oi.order_id = p_order_id
        LEFT JOIN public.recipes r ON r.product_id = oi.product_id AND r.material_id = m.id
        WHERE (v_has_reserves AND EXISTS (
            SELECT 1 FROM public.stock_movements sm2
            WHERE sm2.reference_type = 'order' AND sm2.reference_id = p_order_id
              AND sm2.movement_type = 'RESERVE' AND sm2.material_id = m.id
          ))
          OR (NOT v_has_reserves AND r.id IS NOT NULL)
        GROUP BY m.id, m.on_hand_qty, m.reserved_qty
        ORDER BY m.id
        FOR UPDATE OF m
      LOOP
        IF v_req.req_qty > 0 THEN
          v_new_reserved := GREATEST(0, v_req.reserved_qty - v_req.req_qty);
          UPDATE public.materials SET reserved_qty = v_new_reserved WHERE id = v_req.material_id;
          INSERT INTO public.stock_movements (
            material_id, movement_type, qty_delta, on_hand_after, reserved_after, reference_type, reference_id, actor_user_id, note
          ) VALUES (
            v_req.material_id, 'RELEASE', v_req.req_qty, v_req.on_hand_qty, v_new_reserved, 'order', p_order_id, auth.uid(),
            v_order.order_code || ' cancelled; reservation released'
          );
        END IF;
      END LOOP;
    END IF;

    UPDATE public.orders SET status = 'Cancelled' WHERE id = p_order_id;
    RETURN jsonb_build_object('ok', true, 'status', 'Cancelled');
  END IF;

  IF v_order.status = 'Confirmed' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.stock_movements
      WHERE reference_type = 'order' AND reference_id = p_order_id AND movement_type = 'RESERVE'
    ) INTO v_has_reserves;

    FOR v_req IN
      SELECT
        m.id AS material_id,
        m.on_hand_qty,
        m.reserved_qty,
        CASE
          WHEN v_has_reserves THEN COALESCE((
            SELECT ROUND(SUM(ABS(sm.qty_delta))::numeric, 3)
            FROM public.stock_movements sm
            WHERE sm.reference_type = 'order'
              AND sm.reference_id = p_order_id
              AND sm.movement_type = 'RESERVE'
              AND sm.material_id = m.id
          ), 0)
          ELSE ROUND(SUM(oi.quantity * r.qty_per_cup)::numeric, 3)
        END AS req_qty
      FROM public.materials m
      LEFT JOIN public.order_items oi ON oi.order_id = p_order_id
      LEFT JOIN public.recipes r ON r.product_id = oi.product_id AND r.material_id = m.id
      WHERE (v_has_reserves AND EXISTS (
          SELECT 1 FROM public.stock_movements sm2
          WHERE sm2.reference_type = 'order' AND sm2.reference_id = p_order_id
            AND sm2.movement_type = 'RESERVE' AND sm2.material_id = m.id
        ))
        OR (NOT v_has_reserves AND r.id IS NOT NULL)
      GROUP BY m.id, m.on_hand_qty, m.reserved_qty
      ORDER BY m.id
      FOR UPDATE OF m
    LOOP
      IF v_req.req_qty > 0 THEN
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
      END IF;
    END LOOP;
  ELSIF v_order.status IN ('New', 'Pending Stock') THEN
    RAISE EXCEPTION 'Confirm and reserve stock before advancing order %', v_order.order_code;
  END IF;

  UPDATE public.orders
  SET status = p_target_status,
      fulfilled_at = CASE WHEN p_target_status = 'Fulfilled' AND fulfilled_at IS NULL THEN now() ELSE fulfilled_at END
  WHERE id = p_order_id;

  RETURN jsonb_build_object('ok', true, 'status', p_target_status);
END;
$$;

-- 8. Fix recompute_demand_forecasts: role check, Manila timezone, preserve promo override, Fulfilled-only history
DROP FUNCTION IF EXISTS public.recompute_demand_forecasts(UUID);

CREATE OR REPLACE FUNCTION public.recompute_demand_forecasts(
  p_promo_id UUID DEFAULT NULL,
  p_clear_promo BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT := public.current_user_role();
  v_today DATE := (now() AT TIME ZONE 'Asia/Manila')::DATE;
  v_operating_days INT;
  v_effective_promo_id UUID := NULL;
  v_multiplier NUMERIC(5, 2) := 1.00;
  v_confidence TEXT;
  v_prod RECORD;
  v_last_7d INT;
  v_daily_avg NUMERIC(10, 2);
  v_pred_7d INT;
  v_adj_7d INT;
  v_target_product_id UUID := NULL;
BEGIN
  IF NOT public.is_internal_staff() THEN
    RAISE EXCEPTION 'Forbidden: role % cannot recompute forecasts', COALESCE(v_role, 'anonymous');
  END IF;

  IF p_promo_id IS NOT NULL OR p_clear_promo THEN
    IF v_role NOT IN ('Owner / Demand Planner', 'Administrator') THEN
      RAISE EXCEPTION 'Forbidden: role % cannot modify forecast promotion overrides', COALESCE(v_role, 'anonymous');
    END IF;
  END IF;

  IF p_clear_promo THEN
    v_effective_promo_id := NULL;
  ELSIF p_promo_id IS NOT NULL THEN
    v_effective_promo_id := p_promo_id;
  ELSE
    SELECT df.promo_id INTO v_effective_promo_id
    FROM public.demand_forecasts df
    WHERE df.forecast_date = (SELECT MAX(forecast_date) FROM public.demand_forecasts)
      AND df.promo_id IS NOT NULL
    LIMIT 1;
  END IF;

  SELECT COUNT(DISTINCT DATE(COALESCE(fulfilled_at, created_at) AT TIME ZONE 'Asia/Manila')) INTO v_operating_days
  FROM public.orders
  WHERE status = 'Fulfilled'
    AND DATE(COALESCE(fulfilled_at, created_at) AT TIME ZONE 'Asia/Manila') >= (v_today - 6);

  v_confidence := CASE
    WHEN v_operating_days >= 7 THEN 'Verified 7-Day Window'
    ELSE 'Provisional / Low Confidence'
  END;

  IF v_effective_promo_id IS NOT NULL THEN
    SELECT surge_multiplier, target_product_id INTO v_multiplier, v_target_product_id
    FROM public.promotions
    WHERE id = v_effective_promo_id;
    v_multiplier := COALESCE(v_multiplier, 1.00);
  END IF;

  FOR v_prod IN SELECT id FROM public.products WHERE is_active = true
  LOOP
    SELECT COALESCE(SUM(oi.quantity), 0)::INT INTO v_last_7d
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    WHERE oi.product_id = v_prod.id
      AND o.status = 'Fulfilled'
      AND DATE(COALESCE(o.fulfilled_at, o.created_at) AT TIME ZONE 'Asia/Manila') >= (v_today - 6);

    v_daily_avg := ROUND((v_last_7d::NUMERIC / 7.0), 2);
    v_pred_7d := ROUND(v_daily_avg * 7.0)::INT;

    IF v_effective_promo_id IS NOT NULL AND (v_target_product_id IS NULL OR v_target_product_id = v_prod.id) THEN
      v_adj_7d := CEIL(v_pred_7d * v_multiplier)::INT;
    ELSE
      v_adj_7d := v_pred_7d;
    END IF;

    INSERT INTO public.demand_forecasts (
      product_id, forecast_date, operating_days_count, last_7d_units, daily_moving_avg,
      next_7d_predicted_units, promo_id, adjusted_7d_units, confidence_status, computed_at
    ) VALUES (
      v_prod.id, v_today, v_operating_days, v_last_7d, v_daily_avg,
      v_pred_7d, v_effective_promo_id, v_adj_7d, v_confidence, now()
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
    'multiplier', v_multiplier,
    'promo_id', v_effective_promo_id
  );
END;
$$;

-- 9. Restrict RPC execute grants to authenticated users only
REVOKE ALL ON FUNCTION public.create_order(TEXT, TEXT, TEXT, JSONB) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_purchase_order(UUID, DATE, TEXT, JSONB) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.confirm_order_and_reserve(UUID, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.transition_order_status(UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.receive_purchase_order_partial(UUID, JSONB) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.supplier_acknowledge_po(UUID, DATE, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.adjust_material_stock(UUID, NUMERIC, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.recompute_demand_forecasts(UUID, BOOLEAN) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.create_order(TEXT, TEXT, TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_purchase_order(UUID, DATE, TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_order_and_reserve(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transition_order_status(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.receive_purchase_order_partial(UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.supplier_acknowledge_po(UUID, DATE, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.adjust_material_stock(UUID, NUMERIC, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.recompute_demand_forecasts(UUID, BOOLEAN) TO authenticated;
