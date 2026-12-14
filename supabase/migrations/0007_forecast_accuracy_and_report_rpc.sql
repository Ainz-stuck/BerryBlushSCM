-- ============================================================================
-- BERRY BLUSH SCM — 0007_forecast_accuracy_and_report_rpc.sql
-- Uncapped server-side forecast accuracy (next 7 days [forecast_date+1..+7])
-- and full-history report summary totals.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_forecast_accuracy()
RETURNS TABLE (
  forecast_date DATE,
  period_start DATE,
  period_end DATE,
  product_id UUID,
  product_name TEXT,
  predicted_units INT,
  actual_units INT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  WITH cutoff AS (
    SELECT ((now() AT TIME ZONE 'Asia/Manila')::DATE - 8) AS max_forecast_date
  )
  SELECT
    df.forecast_date,
    (df.forecast_date + 1) AS period_start,
    (df.forecast_date + 7) AS period_end,
    df.product_id,
    p.name AS product_name,
    COALESCE(NULLIF(df.adjusted_7d_units, 0), df.next_7d_predicted_units)::INT AS predicted_units,
    COALESCE((
      SELECT SUM(oi.quantity)::INT
      FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      WHERE oi.product_id = df.product_id
        AND o.status = 'Fulfilled'
        AND DATE(COALESCE(o.fulfilled_at, o.created_at) AT TIME ZONE 'Asia/Manila')
            BETWEEN (df.forecast_date + 1) AND (df.forecast_date + 7)
    ), 0) AS actual_units
  FROM public.demand_forecasts df
  JOIN public.products p ON p.id = df.product_id
  CROSS JOIN cutoff c
  WHERE public.is_internal_staff()
    AND df.forecast_date <= c.max_forecast_date
  ORDER BY df.forecast_date DESC, p.sku ASC
  LIMIT 60;
$$;

CREATE OR REPLACE FUNCTION public.get_report_totals()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT CASE
    WHEN NOT public.is_internal_staff() THEN NULL
    ELSE jsonb_build_object(
      'total_orders', (SELECT COUNT(*)::INT FROM public.orders),
      'stockout_orders', (SELECT COUNT(*)::INT FROM public.orders WHERE status = 'Pending Stock'),
      'total_pos', (SELECT COUNT(*)::INT FROM public.purchase_orders),
      'completed_pos', (SELECT COUNT(*)::INT FROM public.purchase_orders WHERE status = 'Completed'),
      'spoilage_logs', (SELECT COUNT(*)::INT FROM public.stock_movements WHERE movement_type = 'SPOILAGE'),
      'spoilage_units', (SELECT COALESCE(SUM(ABS(qty_delta)), 0)::NUMERIC(12, 3) FROM public.stock_movements WHERE movement_type = 'SPOILAGE')
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.get_forecast_accuracy() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_report_totals() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_forecast_accuracy() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_report_totals() TO authenticated;
