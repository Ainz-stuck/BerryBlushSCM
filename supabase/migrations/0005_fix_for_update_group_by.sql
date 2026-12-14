-- ============================================================================
-- BERRY BLUSH SCM — 0005_fix_for_update_group_by.sql
-- Fixes PostgreSQL "FOR UPDATE is not allowed with GROUP BY clause" by locking
-- target material rows deterministically before aggregating recipe/reserve sums.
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

  -- Deterministically lock all required materials first (avoids FOR UPDATE + GROUP BY error)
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

  IF p_target_status = 'Cancelled' THEN
    IF v_order.status IN ('In Preparation', 'Ready for Pickup') THEN
      RAISE EXCEPTION 'Order % has already deducted ingredients (%); log Spoilage/Adjustment if discarded.', v_order.order_code, v_order.status;
    END IF;

    IF v_order.status = 'Confirmed' THEN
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
