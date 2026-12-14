-- ============================================================================
-- BERRY BLUSH SCM — seed.sql (Idempotent Domain Data & Offline Dump)
-- ============================================================================

-- 1. Roles (7 Authorized Roles: 5 Internal Staff + Supplier + Customer)
INSERT INTO public.roles (name, scope_description) VALUES
  ('Owner / Demand Planner', 'Reviews forecasts, records promo dates, approves planning overrides & POs, views KPI gaps'),
  ('Inventory Staff', 'Monitors on-hand/reserved/expiring materials, logs adjustments/spoilage, reviews shortages'),
  ('Purchasing Staff', 'Reviews forecasted material gaps, checks supplier lead times, creates POs, receives partial/full deliveries'),
  ('Order Staff', 'Encodes social-media customer requests, reserves/deducts ingredients, updates fulfillment statuses'),
  ('Administrator', 'Maintains user accounts, role permissions, security governance, and full configuration'),
  ('Supplier', 'Views assigned purchase orders and acknowledges dispatch dates'),
  ('Customer', 'Places dessert cup orders and views personal fulfillment history')
ON CONFLICT (name) DO UPDATE SET scope_description = EXCLUDED.scope_description;

-- 2. Suppliers (4 Verified Vendors)
INSERT INTO public.suppliers (id, vendor_name, category, contact_person, email, phone, lead_time_days, minimum_order_qty, unit, reliability_score, status) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Valley Dairy Fresh Farms', 'Dairy & Creams', 'Elena Santos', 'supplier@valleydairy.local', '+63 917 442 8891', 1, 10, 'kg', 98.50, 'Preferred'),
  ('11111111-1111-4111-8111-111111111102', 'Golden Crust Wholesale Bakery', 'Bakery Ingredients', 'Carlos Mercado', 'orders@goldencrust.local', '+63 920 119 5532', 2, 20, 'kg', 96.00, 'Active'),
  ('11111111-1111-4111-8111-111111111103', 'CrystalPack Food Containers Co.', 'Cup Packaging', 'Melissa Tan', 'sales@crystalpack.local', '+63 918 732 1109', 4, 500, 'pcs', 94.20, 'Preferred'),
  ('11111111-1111-4111-8111-111111111104', 'Highland Berry Growers Cooperative', 'Fruit & Compotes', 'Pastor Dizon', 'coop@highlandberry.local', '+63 922 884 6610', 2, 15, 'kg', 97.00, 'Active')
ON CONFLICT (id) DO NOTHING;

-- 3. Products (4 Berry Blush Dessert Variants)
INSERT INTO public.products (id, sku, name, variant, cup_size, category_tag, unit_price) VALUES
  ('22222222-2222-4222-8222-222222222201', 'BB-CUP-12', 'Classic Strawberry Graham Cup', '12oz Transparent Cup', '12oz', '12oz Classic', 120.00),
  ('22222222-2222-4222-8222-222222222202', 'BB-CUP-16', 'Double Cream Blush Deluxe', '16oz Transparent Cup', '16oz', '16oz Deluxe', 160.00),
  ('22222222-2222-4222-8222-222222222203', 'BB-CUP-08', 'Graham Crunch Mini Cup', '8oz Transparent Cup', '8oz', '8oz Mini', 85.00),
  ('22222222-2222-4222-8222-222222222204', 'BB-BND-06', 'Berry Blush Celebration Pack', '6-Cup Bundle Multi-pack', '6x 12oz', '6-Cup Bundle', 680.00)
ON CONFLICT (sku) DO NOTHING;

-- 4. Materials (Ingredients & Packaging with realistic stock balances & reorder points)
INSERT INTO public.materials (id, sku, name, category, unit, on_hand_qty, reserved_qty, reorder_point, max_capacity, unit_cost, shelf_life_days, expiry_date, batch_number, supplier_id, is_slow_moving) VALUES
  ('33333333-3333-4333-8333-333333333301', 'RM-GRAHAM-01', 'Crushed Graham Crackers', 'Ingredients', 'kg', 22.500, 0.000, 10.000, 40.000, 180.00, 90, CURRENT_DATE + 75, 'LOT-GH-9912', '11111111-1111-4111-8111-111111111102', false),
  ('33333333-3333-4333-8333-333333333302', 'RM-CREAM-02', 'Chilled Sweet Dairy Cream Filling', 'Ingredients', 'kg', 16.400, 0.000, 18.000, 45.000, 240.00, 3, CURRENT_DATE + 2, 'LOT-CR-1105', '11111111-1111-4111-8111-111111111101', false),
  ('33333333-3333-4333-8333-333333333303', 'RM-STRAW-03', 'Fresh Strawberry Compote & Slices', 'Ingredients', 'kg', 14.800, 0.000, 8.000, 25.000, 280.00, 3, CURRENT_DATE + 2, 'LOT-SB-204', '11111111-1111-4111-8111-111111111104', true),
  ('33333333-3333-4333-8333-333333333304', 'PKG-CUP12-04', 'Transparent PET Cups (12oz + Lids)', 'Packaging', 'pcs', 210.000, 0.000, 280.000, 1200.000, 4.80, NULL, NULL, 'LOT-CP-440', '11111111-1111-4111-8111-111111111103', false),
  ('33333333-3333-4333-8333-333333333305', 'PKG-CUP16-05', 'Transparent PET Deluxe Cups (16oz + Lids)', 'Packaging', 'pcs', 440.000, 0.000, 180.000, 900.000, 5.20, NULL, NULL, 'LOT-CP-441', '11111111-1111-4111-8111-111111111103', false),
  ('33333333-3333-4333-8333-333333333306', 'PKG-CUP08-06', 'Transparent Mini Cups (8oz + Flat Lids)', 'Packaging', 'pcs', 310.000, 0.000, 140.000, 800.000, 4.20, NULL, NULL, 'LOT-CP-442', '11111111-1111-4111-8111-111111111103', false),
  ('33333333-3333-4333-8333-333333333307', 'PKG-CARRY-07', '6-Cup Kraft Carrier Box & Ribbon', 'Packaging', 'pcs', 35.000, 0.000, 20.000, 150.000, 17.00, NULL, NULL, 'LOT-BX-112', '11111111-1111-4111-8111-111111111103', true)
ON CONFLICT (sku) DO NOTHING;

-- 5. Recipes (BOM units expressed in each material's base unit: kg for ingredients, pcs for packaging)
INSERT INTO public.recipes (product_id, material_id, qty_per_cup, notes) VALUES
  -- Classic 12oz
  ('22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333301', 0.0400, '40g honey graham crust'),
  ('22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333302', 0.0900, '90g sweet dairy cream blend'),
  ('22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333303', 0.0300, '30g strawberry compote'),
  ('22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333304', 1.0000, '1x 12oz cup + dome lid'),
  -- Double Cream Deluxe 16oz
  ('22222222-2222-4222-8222-222222222202', '33333333-3333-4333-8333-333333333301', 0.0550, '55g honey graham crust'),
  ('22222222-2222-4222-8222-222222222202', '33333333-3333-4333-8333-333333333302', 0.1300, '130g double cream blend'),
  ('22222222-2222-4222-8222-222222222202', '33333333-3333-4333-8333-333333333303', 0.0450, '45g strawberry slices & glaze'),
  ('22222222-2222-4222-8222-222222222202', '33333333-3333-4333-8333-333333333305', 1.0000, '1x 16oz cup + dome lid'),
  -- Graham Crunch Mini 8oz
  ('22222222-2222-4222-8222-222222222203', '33333333-3333-4333-8333-333333333301', 0.0300, '30g honey graham crust'),
  ('22222222-2222-4222-8222-222222222203', '33333333-3333-4333-8333-333333333302', 0.0600, '60g cream swirl'),
  ('22222222-2222-4222-8222-222222222203', '33333333-3333-4333-8333-333333333303', 0.0200, '20g strawberry sauce'),
  ('22222222-2222-4222-8222-222222222203', '33333333-3333-4333-8333-333333333306', 1.0000, '1x 8oz mini cup + flat lid'),
  -- Celebration Pack (6x 12oz)
  ('22222222-2222-4222-8222-222222222204', '33333333-3333-4333-8333-333333333301', 0.2400, '240g graham (6x 40g)'),
  ('22222222-2222-4222-8222-222222222204', '33333333-3333-4333-8333-333333333302', 0.5400, '540g cream (6x 90g)'),
  ('22222222-2222-4222-8222-222222222204', '33333333-3333-4333-8333-333333333303', 0.1800, '180g berries (6x 30g)'),
  ('22222222-2222-4222-8222-222222222204', '33333333-3333-4333-8333-333333333304', 6.0000, '6x 12oz cups + lids'),
  ('22222222-2222-4222-8222-222222222204', '33333333-3333-4333-8333-333333333307', 1.0000, '1x 6-cup carrier box + ribbon')
ON CONFLICT (product_id, material_id) DO NOTHING;

-- 6. Completed Orders Across Trailing 7 Operating Days (Drives Real Moving-Average Forecast)
INSERT INTO public.orders (id, order_code, customer_name, channel, scheduled_pickup, status, total_amount, created_at, fulfilled_at) VALUES
  ('44444444-4444-4444-8444-444444444401', 'ORD-BB-701', 'Camille Soriano', 'Instagram', 'Day -6 Pickup', 'Fulfilled', 5400.00, now() - interval '6 days', now() - interval '6 days'),
  ('44444444-4444-4444-8444-444444444402', 'ORD-BB-702', 'TikTok Live Batch A', 'TikTok', 'Day -5 Pickup', 'Fulfilled', 7680.00, now() - interval '5 days', now() - interval '5 days'),
  ('44444444-4444-4444-8444-444444444403', 'ORD-BB-703', 'Gabriel Aquino', 'Facebook', 'Day -4 Pickup', 'Fulfilled', 6120.00, now() - interval '4 days', now() - interval '4 days'),
  ('44444444-4444-4444-8444-444444444404', 'ORD-BB-704', 'Campus Bake Pop-up', 'Direct Phone', 'Day -3 Pickup', 'Fulfilled', 6880.00, now() - interval '3 days', now() - interval '3 days'),
  ('44444444-4444-4444-8444-444444444405', 'ORD-BB-705', 'Patricia Mendoza', 'Instagram', 'Day -2 Pickup', 'Fulfilled', 8320.00, now() - interval '2 days', now() - interval '2 days'),
  ('44444444-4444-4444-8444-444444444406', 'ORD-BB-706', 'Marco Villanueva', 'TikTok', 'Day -1 Pickup', 'Fulfilled', 9160.00, now() - interval '1 day', now() - interval '1 day'),
  ('44444444-4444-4444-8444-444444444407', 'ORD-BB-707', 'David Lee', 'Direct Phone', 'Today Fulfilled', 'Fulfilled', 4400.00, now() - interval '2 hours', now() - interval '1 hour'),
  -- Active Unfulfilled Orders + 1 Cancelled Order (excluded from forecast)
  ('44444444-4444-4444-8444-444444444408', 'ORD-BB-881', 'Jessica Alcantara', 'Instagram', 'Today, 3:30 PM', 'Ready for Pickup', 800.00, now() - interval '3 hours', now() - interval '30 minutes'),
  ('44444444-4444-4444-8444-444444444409', 'ORD-BB-882', 'Sophia Grace Tan', 'Facebook', 'Tomorrow, 11:00 AM', 'New', 510.00, now() - interval '20 minutes', NULL),
  ('44444444-4444-4444-8444-444444444410', 'ORD-BB-880', 'Cancelled Test Request', 'Instagram', 'Yesterday', 'Cancelled', 1200.00, now() - interval '1 day', NULL)
ON CONFLICT (order_code) DO NOTHING;

INSERT INTO public.order_items (order_id, product_id, quantity, unit_price)
SELECT * FROM (VALUES
  ('44444444-4444-4444-8444-444444444401'::uuid, '22222222-2222-4222-8222-222222222201'::uuid, 45, 120.00),
  ('44444444-4444-4444-8444-444444444402'::uuid, '22222222-2222-4222-8222-222222222202'::uuid, 48, 160.00),
  ('44444444-4444-4444-8444-444444444403'::uuid, '22222222-2222-4222-8222-222222222201'::uuid, 34, 120.00),
  ('44444444-4444-4444-8444-444444444403'::uuid, '22222222-2222-4222-8222-222222222203'::uuid, 24, 85.00),
  ('44444444-4444-4444-8444-444444444404'::uuid, '22222222-2222-4222-8222-222222222203'::uuid, 40, 85.00),
  ('44444444-4444-4444-8444-444444444404'::uuid, '22222222-2222-4222-8222-222222222204'::uuid, 5, 680.00),
  ('44444444-4444-4444-8444-444444444405'::uuid, '22222222-2222-4222-8222-222222222201'::uuid, 52, 120.00),
  ('44444444-4444-4444-8444-444444444405'::uuid, '22222222-2222-4222-8222-222222222202'::uuid, 13, 160.00),
  ('44444444-4444-4444-8444-444444444406'::uuid, '22222222-2222-4222-8222-222222222201'::uuid, 45, 120.00),
  ('44444444-4444-4444-8444-444444444406'::uuid, '22222222-2222-4222-8222-222222222202'::uuid, 23, 160.00),
  ('44444444-4444-4444-8444-444444444407'::uuid, '22222222-2222-4222-8222-222222222203'::uuid, 28, 85.00),
  ('44444444-4444-4444-8444-444444444407'::uuid, '22222222-2222-4222-8222-222222222204'::uuid, 3, 680.00),
  ('44444444-4444-4444-8444-444444444408'::uuid, '22222222-2222-4222-8222-222222222201'::uuid, 4, 120.00),
  ('44444444-4444-4444-8444-444444444408'::uuid, '22222222-2222-4222-8222-222222222202'::uuid, 2, 160.00),
  ('44444444-4444-4444-8444-444444444409'::uuid, '22222222-2222-4222-8222-222222222203'::uuid, 6, 85.00),
  ('44444444-4444-4444-8444-444444444410'::uuid, '22222222-2222-4222-8222-222222222201'::uuid, 10, 120.00)
) AS v(order_id, product_id, quantity, unit_price)
WHERE NOT EXISTS (SELECT 1 FROM public.order_items oi WHERE oi.order_id = v.order_id);

-- 7. Purchase Orders (Includes Pending Approval & Approved/Dispatched Open Inbound POs)
INSERT INTO public.purchase_orders (id, po_number, supplier_id, status, order_date, expected_delivery, total_cost, notes) VALUES
  ('55555555-5555-4555-8555-555555555501', 'PO-2026-088', '11111111-1111-4111-8111-111111111103', 'Dispatched', CURRENT_DATE - 2, CURRENT_DATE + 1, 2400.00, 'Inbound 12oz PET cups batch'),
  ('55555555-5555-4555-8555-555555555502', 'PO-2026-089', '11111111-1111-4111-8111-111111111101', 'Pending Approval', CURRENT_DATE, CURRENT_DATE + 1, 3600.00, 'Replenish chilled sweet dairy cream'),
  ('55555555-5555-4555-8555-555555555503', 'PO-2026-087', '11111111-1111-4111-8111-111111111102', 'Completed', CURRENT_DATE - 5, CURRENT_DATE - 3, 4500.00, 'Honey graham stock completed')
ON CONFLICT (po_number) DO NOTHING;

INSERT INTO public.purchase_order_items (po_id, material_id, ordered_qty, received_qty, unit_cost) VALUES
  ('55555555-5555-4555-8555-555555555501', '33333333-3333-4333-8333-333333333304', 500.000, 0.000, 4.80),
  ('55555555-5555-4555-8555-555555555502', '33333333-3333-4333-8333-333333333302', 15.000, 0.000, 240.00),
  ('55555555-5555-4555-8555-555555555503', '33333333-3333-4333-8333-333333333301', 25.000, 25.000, 180.00)
ON CONFLICT (po_id, material_id) DO NOTHING;

-- 8. Promotions
INSERT INTO public.promotions (id, event_name, start_date, end_date, surge_multiplier, target_product_id, status, notes) VALUES
  ('66666666-6666-4666-8666-666666666601', 'Campus Sports Festival Weekend', CURRENT_DATE + 2, CURRENT_DATE + 4, 1.60, NULL, 'Upcoming', 'University sports fair across the street; manual Owner override (+60% surge).'),
  ('66666666-6666-4666-8666-666666666602', 'Black Friday Bundle Promo', CURRENT_DATE + 10, CURRENT_DATE + 12, 1.45, '22222222-2222-4222-8222-222222222204', 'Upcoming', '6-Cup bundle campaign (+45% surge on celebration packs).'),
  ('66666666-6666-4666-8666-666666666603', 'Valentine Rush Pre-Stage', CURRENT_DATE + 45, CURRENT_DATE + 50, 1.85, NULL, 'Draft', 'Peak seasonal rush; packaging PO must be approved 3 weeks prior.')
ON CONFLICT (id) DO NOTHING;

-- 9. Initial Audit Stock Movement Logs
INSERT INTO public.stock_movements (material_id, movement_type, qty_delta, on_hand_after, reserved_after, reference_type, reference_id, note)
SELECT '33333333-3333-4333-8333-333333333301', 'RECEIPT_PO', 25.000, 22.500, 0.000, 'purchase_order', '55555555-5555-4555-8555-555555555503', 'PO-2026-087 full delivery verified'
WHERE NOT EXISTS (SELECT 1 FROM public.stock_movements WHERE note = 'PO-2026-087 full delivery verified');

INSERT INTO public.stock_movements (material_id, movement_type, qty_delta, on_hand_after, reserved_after, reference_type, reference_id, note)
SELECT '33333333-3333-4333-8333-333333333302', 'SPOILAGE', -1.200, 16.400, 0.000, 'manual_audit', '33333333-3333-4333-8333-333333333302', 'Expired 72h chilled cream batch discarded'
WHERE NOT EXISTS (SELECT 1 FROM public.stock_movements WHERE note = 'Expired 72h chilled cream batch discarded');

-- 10. Compute Initial 7-Day Moving Average Forecast Snapshot
SELECT public.recompute_demand_forecasts(NULL);
