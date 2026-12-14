-- ============================================================================
-- BERRY BLUSH SCM — 0004_seed_guard_and_login_audit.sql
-- Allows postgres/service_role seeding of forecasts & adds safe last_login_at RPC.
-- ============================================================================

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

CREATE OR REPLACE FUNCTION public.touch_last_login()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;
  UPDATE public.users
  SET last_login_at = now()
  WHERE id = auth.uid()
    AND status <> 'Inactive';
END;
$$;

REVOKE ALL ON FUNCTION public.touch_last_login() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.touch_last_login() TO authenticated;
