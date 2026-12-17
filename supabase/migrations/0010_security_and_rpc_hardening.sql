-- ============================================================================
-- BERRY BLUSH SCM — 0010_security_and_rpc_hardening.sql
-- 1. Make guard_material_stock_columns SECURITY INVOKER & fix admin SQL check
--    in recompute_demand_forecasts (plus return forecast_date).
-- 2. Require Supplier role in current_user_supplier_id().
-- 3. Restrict recipes & promotions SELECT RLS to internal staff.
-- 4. Guard active forecast promotions from non-Owner edits/deletes at DB level.
-- 5. Drop unused direct-INSERT RLS policy on purchase_orders.
-- ============================================================================

-- 1. Fix SECURITY INVOKER on material stock guard trigger
CREATE OR REPLACE FUNCTION public.guard_material_stock_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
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

-- 2. Return NULL supplier_id unless the active user actually holds the Supplier role
CREATE OR REPLACE FUNCTION public.current_user_supplier_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT u.supplier_id
  FROM public.users u
  JOIN public.roles r ON r.id = u.role_id
  WHERE u.id = auth.uid()
    AND u.status <> 'Inactive'
    AND r.name = 'Supplier'
  LIMIT 1;
$$;

-- 3. Restrict recipes & promotions reads to internal staff only
DROP POLICY IF EXISTS "authenticated_read_recipes" ON public.recipes;
CREATE POLICY "staff_read_recipes" ON public.recipes FOR SELECT TO authenticated
  USING (public.is_internal_staff());

DROP POLICY IF EXISTS "authenticated_read_promotions" ON public.promotions;
CREATE POLICY "staff_read_promotions" ON public.promotions FOR SELECT TO authenticated
  USING (public.is_internal_staff());

-- 4. Drop unused direct-INSERT policy on purchase_orders (all POs use create_purchase_order RPC)
DROP POLICY IF EXISTS "purchasing_insert_pending_pos" ON public.purchase_orders;

-- 5. Prevent non-Owner roles from modifying or deleting an active forecast promotion via REST
CREATE OR REPLACE FUNCTION public.guard_active_forecast_promotion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND public.current_user_role() <> 'Owner / Demand Planner' THEN
    IF EXISTS (
      SELECT 1
      FROM public.demand_forecasts df
      WHERE df.forecast_date = (SELECT MAX(forecast_date) FROM public.demand_forecasts)
        AND df.promo_id = OLD.id
    ) THEN
      RAISE EXCEPTION 'Only Owner / Demand Planner can modify or delete a promotion currently applied to the forecast.';
    END IF;
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_active_forecast_promotion ON public.promotions;
CREATE TRIGGER trg_guard_active_forecast_promotion
  BEFORE UPDATE OR DELETE ON public.promotions
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_active_forecast_promotion();

-- 6. Fix admin-SQL check inside SECURITY DEFINER recompute_demand_forecasts & return forecast_date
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
  v_is_admin_sql BOOLEAN := (
    auth.uid() IS NULL
    AND (auth.role() = 'service_role' OR session_user IN ('postgres', 'supabase_admin'))
  );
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
    'forecast_date', v_today,
    'operating_days', v_operating_days,
    'confidence_status', v_confidence,
    'multiplier', v_multiplier,
    'promo_id', v_effective_promo_id
  );
END;
$$;
