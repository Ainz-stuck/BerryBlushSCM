-- ============================================================================
-- BERRY BLUSH SCM — 0008_audit_security_and_state_guards.sql
-- 1. Restrict Purchasing Staff PO updates to cancelling Pending Approval POs.
-- 2. Drop direct UPDATE policy on orders so all transitions use atomic RPCs.
-- 3. Enforce monotonic / non-duplicate order transitions in transition_order_status.
-- ============================================================================

DROP POLICY IF EXISTS "purchasing_update_pending_pos" ON public.purchase_orders;
DROP POLICY IF EXISTS "purchasing_cancel_pending_pos" ON public.purchase_orders;
CREATE POLICY "purchasing_cancel_pending_pos" ON public.purchase_orders FOR UPDATE TO authenticated
  USING (
    public.current_user_role() = 'Purchasing Staff'
    AND status = 'Pending Approval'
  )
  WITH CHECK (
    public.current_user_role() = 'Purchasing Staff'
    AND status = 'Cancelled'
  );

DROP POLICY IF EXISTS "order_staff_update_orders" ON public.orders;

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
