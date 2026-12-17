-- ============================================================================
-- BERRY BLUSH SCM — 0009_rls_stock_guard_and_planning_fixes.sql
-- 1. Drop direct write RLS on purchase_order_items, orders, and order_items.
-- 2. Block direct on_hand_qty/reserved_qty edits on materials & log initial stock.
-- 3. Narrow public.users SELECT RLS to own profile, Owner, and Administrator.
-- 4. Reject/auto-clear Archived promotions in recompute_demand_forecasts.
-- 5. Set Asia/Manila order_date in create_purchase_order & lock materials
--    deterministically in receive_purchase_order_partial.
-- ============================================================================

-- 1. Remove unused direct-write policies (all mutations go through atomic RPCs)
DROP POLICY IF EXISTS "purchasing_manage_po_items" ON public.purchase_order_items;
DROP POLICY IF EXISTS "staff_insert_orders" ON public.orders;
DROP POLICY IF EXISTS "staff_insert_order_items" ON public.order_items;

-- 2. Restrict user PII directory reads to own row, Owner / Demand Planner, and Administrator
DROP POLICY IF EXISTS "read_own_or_admin_users" ON public.users;
CREATE POLICY "read_own_or_admin_users" ON public.users FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.current_user_role() IN ('Administrator', 'Owner / Demand Planner')
  );

-- 3. Guard materials.on_hand_qty & reserved_qty from direct REST updates
CREATE OR REPLACE FUNCTION public.guard_material_stock_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF (NEW.on_hand_qty IS DISTINCT FROM OLD.on_hand_qty OR NEW.reserved_qty IS DISTINCT FROM OLD.reserved_qty) THEN
    IF COALESCE(current_setting('app.allow_stock_mutation', true), '') <> '1'
       AND NOT (auth.uid() IS NULL AND current_user IN ('postgres', 'service_role', 'supabase_admin')) THEN
      RAISE EXCEPTION 'Stock quantities must be modified through atomic order, PO, or adjustment RPCs.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_material_stock_columns ON public.materials;
CREATE TRIGGER trg_guard_material_stock_columns
  BEFORE UPDATE ON public.materials
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_material_stock_columns();

CREATE OR REPLACE FUNCTION public.log_initial_material_stock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NEW.on_hand_qty > 0 AND auth.uid() IS NOT NULL THEN
    INSERT INTO public.stock_movements (
      material_id, movement_type, qty_delta, on_hand_after, reserved_after,
      reference_type, reference_id, actor_user_id, note
    ) VALUES (
      NEW.id, 'ADJUSTMENT', NEW.on_hand_qty, NEW.on_hand_qty, NEW.reserved_qty,
      'manual_audit', NEW.id, auth.uid(), 'Initial stock balance recorded'
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_initial_material_stock ON public.materials;
CREATE TRIGGER trg_log_initial_material_stock
  AFTER INSERT ON public.materials
  FOR EACH ROW
  EXECUTE FUNCTION public.log_initial_material_stock();

-- 4. Update stock-mutating RPCs to set transaction-local guard + deterministic locking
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

  IF EXISTS (
    SELECT 1 FROM public.order_items oi
    WHERE oi.order_id = p_order_id
      AND NOT EXISTS (SELECT 1 FROM public.recipes r WHERE r.product_id = oi.product_id)
  ) THEN
    RAISE EXCEPTION 'Cannot confirm order %: one or more ordered products have no recipe BOM configured.', v_order.order_code;
  END IF;

  PERFORM 1
  FROM public.materials m
  WHERE m.id IN (
    SELECT DISTINCT r.material_id
    FROM public.order_items oi
    JOIN public.recipes r ON r.product_id = oi.product_id
    WHERE oi.order_id = p_order_id
  )
  ORDER BY m.id
  FOR UPDATE;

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

  PERFORM set_config('app.allow_stock_mutation', '1', true);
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

  IF v_order.status = p_target_status THEN
    RAISE EXCEPTION 'Order % is already %', v_order.order_code, v_order.status;
  END IF;

  IF v_order.status = 'Ready for Pickup' AND p_target_status = 'In Preparation' THEN
    RAISE EXCEPTION 'Order % is already Ready for Pickup and cannot revert to In Preparation', v_order.order_code;
  END IF;

  IF p_target_status = 'Cancelled' AND v_order.status IN ('In Preparation', 'Ready for Pickup') THEN
    RAISE EXCEPTION 'Order % has already deducted ingredients (%); log Spoilage/Adjustment if discarded.', v_order.order_code, v_order.status;
  END IF;

  IF p_target_status <> 'Cancelled' AND v_order.status IN ('New', 'Pending Stock') THEN
    RAISE EXCEPTION 'Confirm and reserve stock before advancing order %', v_order.order_code;
  END IF;

  IF v_order.status = 'Confirmed' THEN
    PERFORM set_config('app.allow_stock_mutation', '1', true);

    SELECT EXISTS (
      SELECT 1 FROM public.stock_movements
      WHERE reference_type = 'order' AND reference_id = p_order_id AND movement_type = 'RESERVE'
    ) INTO v_has_reserves;

    PERFORM 1
    FROM public.materials m
    WHERE (v_has_reserves AND m.id IN (
        SELECT DISTINCT sm.material_id FROM public.stock_movements sm
        WHERE sm.reference_type = 'order' AND sm.reference_id = p_order_id AND sm.movement_type = 'RESERVE'
      ))
      OR (NOT v_has_reserves AND m.id IN (
        SELECT DISTINCT r.material_id FROM public.order_items oi
        JOIN public.recipes r ON r.product_id = oi.product_id
        WHERE oi.order_id = p_order_id
      ))
    ORDER BY m.id
    FOR UPDATE;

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
    LOOP
      IF v_req.req_qty <= 0 THEN
        CONTINUE;
      END IF;

      v_new_reserved := GREATEST(0, v_req.reserved_qty - v_req.req_qty);

      IF p_target_status = 'Cancelled' THEN
        UPDATE public.materials SET reserved_qty = v_new_reserved WHERE id = v_req.material_id;
        INSERT INTO public.stock_movements (
          material_id, movement_type, qty_delta, on_hand_after, reserved_after, reference_type, reference_id, actor_user_id, note
        ) VALUES (
          v_req.material_id, 'RELEASE', v_req.req_qty, v_req.on_hand_qty, v_new_reserved, 'order', p_order_id, auth.uid(),
          v_order.order_code || ' cancelled; reservation released'
        );
      ELSE
        v_new_on_hand := v_req.on_hand_qty - v_req.req_qty;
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
  END IF;

  UPDATE public.orders
  SET status = p_target_status,
      fulfilled_at = CASE WHEN p_target_status = 'Fulfilled' AND fulfilled_at IS NULL THEN now() ELSE fulfilled_at END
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

  -- Lock all target materials in deterministic ID order to prevent deadlocks
  PERFORM 1
  FROM public.materials m
  WHERE m.id IN (
    SELECT DISTINCT (e->>'material_id')::UUID
    FROM jsonb_array_elements(p_items) e
    WHERE (e->>'receive_qty')::NUMERIC > 0
  )
  ORDER BY m.id
  FOR UPDATE;

  PERFORM set_config('app.allow_stock_mutation', '1', true);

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

    SELECT * INTO v_mat FROM public.materials WHERE id = v_mat_id;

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

  PERFORM set_config('app.allow_stock_mutation', '1', true);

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

-- 5. Use Asia/Manila order_date inside create_purchase_order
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
  v_today DATE := (now() AT TIME ZONE 'Asia/Manila')::DATE;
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
  v_year := to_char(v_today, 'YYYY');
  v_po_number := 'PO-' || v_year || '-' || LPAD(nextval('public.po_number_seq')::TEXT, 3, '0');

  INSERT INTO public.purchase_orders (
    po_number, supplier_id, status, order_date, expected_delivery, total_cost, authorized_by, notes
  ) VALUES (
    v_po_number,
    p_supplier_id,
    v_status,
    v_today,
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

-- 6. Reject or auto-clear Archived promotions in recompute_demand_forecasts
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
  v_is_admin_sql BOOLEAN := (auth.uid() IS NULL AND current_user IN ('postgres', 'service_role', 'supabase_admin'));
  v_today DATE := (now() AT TIME ZONE 'Asia/Manila')::DATE;
  v_operating_days INT;
  v_effective_promo_id UUID := NULL;
  v_promo_status TEXT := NULL;
  v_multiplier NUMERIC(5, 2) := 1.00;
  v_confidence TEXT;
  v_prod RECORD;
  v_last_7d INT;
  v_daily_avg NUMERIC(10, 2);
  v_pred_7d INT;
  v_adj_7d INT;
  v_target_product_id UUID := NULL;
BEGIN
  IF NOT v_is_admin_sql AND NOT public.is_internal_staff() THEN
    RAISE EXCEPTION 'Forbidden: role % cannot recompute forecasts', COALESCE(v_role, 'anonymous');
  END IF;

  IF NOT v_is_admin_sql AND (p_promo_id IS NOT NULL OR p_clear_promo) THEN
    IF v_role <> 'Owner / Demand Planner' THEN
      RAISE EXCEPTION 'Forbidden: only Owner / Demand Planner can apply or clear forecast promotion overrides';
    END IF;
  END IF;

  IF p_clear_promo THEN
    v_effective_promo_id := NULL;
  ELSIF p_promo_id IS NOT NULL THEN
    SELECT surge_multiplier, target_product_id, status
    INTO v_multiplier, v_target_product_id, v_promo_status
    FROM public.promotions
    WHERE id = p_promo_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Promotion not found.';
    END IF;
    IF v_promo_status = 'Archived' THEN
      RAISE EXCEPTION 'Archived promotions cannot be applied to the demand forecast.';
    END IF;
    v_effective_promo_id := p_promo_id;
    v_multiplier := COALESCE(v_multiplier, 1.00);
  ELSE
    SELECT df.promo_id, p.surge_multiplier, p.target_product_id
    INTO v_effective_promo_id, v_multiplier, v_target_product_id
    FROM public.demand_forecasts df
    JOIN public.promotions p ON p.id = df.promo_id
    WHERE df.forecast_date = (SELECT MAX(forecast_date) FROM public.demand_forecasts)
      AND df.promo_id IS NOT NULL
      AND p.status <> 'Archived'
    LIMIT 1;
    v_multiplier := COALESCE(v_multiplier, 1.00);
  END IF;

  SELECT COUNT(DISTINCT DATE(COALESCE(fulfilled_at, created_at) AT TIME ZONE 'Asia/Manila')) INTO v_operating_days
  FROM public.orders
  WHERE status = 'Fulfilled'
    AND DATE(COALESCE(fulfilled_at, created_at) AT TIME ZONE 'Asia/Manila') >= (v_today - 6);

  v_confidence := CASE
    WHEN v_operating_days >= 7 THEN 'Verified 7-Day Window'
    ELSE 'Provisional / Low Confidence'
  END;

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
