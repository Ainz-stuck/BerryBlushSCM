import {
  SalesHistoryRecord,
  InventoryItem,
  RecipeBOM,
  SupplierProfile,
  PurchaseOrderRecord,
  PromotionEvent,
  CustomerOrderRecord,
  ReportMetric,
  SystemStaffUser,
  ProductForecastRow,
  KpiCardItem,
} from "@/types";

/* ==========================================================================
   1. Demand Forecast & KPI Mock Data
   ========================================================================== */

export const SAMPLE_KPI_CARDS: KpiCardItem[] = [
  {
    id: "kpi-forecasted-cups",
    title: "Forecasted Cups",
    value: "520",
    subtitle: "Predicted next 7-day demand",
    metricDetail: "Trailing sales average: 74 cups/day (+8% vs last week)",
    badgeText: "7-Day Moving Avg × 7",
    badgeType: "info",
    iconType: "cup",
    formulaBadge: "7-Day Moving Avg × 7",
    accentType: "berry",
  },
  {
    id: "kpi-potential-shortage",
    title: "Potential Shortage",
    value: "35 Cups",
    subtitle: "Projected ingredient & cup gaps",
    metricDetail: "Chilled dairy cream buffer short by 4.2 kg by Sunday",
    badgeText: "Required − Projected Available",
    badgeType: "alert",
    iconType: "shortage",
    formulaBadge: "Required − Projected Available",
    accentType: "rose",
  },
  {
    id: "kpi-slow-moving",
    title: "Slow-Moving Items",
    value: "1 Material",
    subtitle: "Low-demand products/materials at risk of excess stock or spoilage",
    metricDetail: "Fresh sliced strawberry batch exp. in 48h (batch #SB-204)",
    badgeText: "Perishable Risk",
    badgeType: "warning",
    iconType: "slow",
    formulaBadge: "Perishable Spoilage Risk",
    accentType: "amber",
  },
  {
    id: "kpi-pending-purchases",
    title: "Pending Purchases",
    value: "2 Inbound",
    subtitle: "Open purchase orders & incoming supplier deliveries",
    metricDetail: "PO #BB-2026-088 (Transparent Cups) arriving Friday 10 AM",
    badgeText: "Inbound PO Tracking",
    badgeType: "neutral",
    iconType: "purchase",
    formulaBadge: "Inbound PO Tracking",
    accentType: "blue",
  },
];

export const SAMPLE_FORECAST_ROWS: ProductForecastRow[] = [
  {
    id: "prod-1",
    productName: "Classic Strawberry Graham Cup",
    variant: "12oz Transparent Cup",
    cupSize: "12oz",
    last7DaysSales: "210 cups",
    next7DaysForecast: "235 cups",
    statusNote: "Top Seller • High Spoilage Sensitivity",
    recipeSpecs: "Crushed Graham Cracker (40g), Creamy Blend (90g), Strawberry Compote (30g)",
  },
  {
    id: "prod-2",
    productName: "Double Cream Blush Deluxe",
    variant: "16oz Transparent Cup",
    cupSize: "16oz",
    last7DaysSales: "145 cups",
    next7DaysForecast: "160 cups",
    statusNote: "Premium Cup • Heavy Cream Demand",
    recipeSpecs: "Crushed Graham Cracker (55g), Creamy Blend (130g), Strawberry Slices (45g)",
  },
  {
    id: "prod-3",
    productName: "Graham Crunch Mini Cup",
    variant: "8oz Transparent Cup",
    cupSize: "8oz",
    last7DaysSales: "98 cups",
    next7DaysForecast: "115 cups",
    statusNote: "School Events & Afternoon Snack Rush",
    recipeSpecs: "Crushed Graham Cracker (30g), Creamy Blend (60g), Strawberry Sauce (20g)",
  },
  {
    id: "prod-4",
    productName: "Berry Blush Celebration Pack",
    variant: "6-Cup Bundle Multi-pack",
    cupSize: "Bundle (6x 12oz)",
    last7DaysSales: "18 packs (108 cups)",
    next7DaysForecast: "22 packs (132 cups)",
    statusNote: "Weekend Social Media Pre-orders",
    recipeSpecs: "6x Standard 12oz Dessert Cups + Carrier Packaging & Spoon Sets",
  },
];

/* ==========================================================================
   2. Sales History Mock Data
   ========================================================================== */

export const MOCK_SALES_HISTORY: SalesHistoryRecord[] = [
  {
    id: "sale-101",
    date: "Nov 6, 2026",
    channel: "Instagram DM",
    product: "Classic Strawberry Graham Cup (12oz)",
    cupsSold: 34,
    unitPrice: 120,
    totalRevenue: 4080,
    batchCode: "BATCH-NOV06-A",
  },
  {
    id: "sale-102",
    date: "Nov 6, 2026",
    channel: "TikTok Shop",
    product: "Double Cream Blush Deluxe (16oz)",
    cupsSold: 28,
    unitPrice: 160,
    totalRevenue: 4480,
    batchCode: "BATCH-NOV06-B",
  },
  {
    id: "sale-103",
    date: "Nov 5, 2026",
    channel: "Facebook Messenger",
    product: "Berry Blush Celebration Pack (6-Cup)",
    cupsSold: 6,
    unitPrice: 680,
    totalRevenue: 4080,
    batchCode: "BATCH-NOV05-C",
  },
  {
    id: "sale-104",
    date: "Nov 5, 2026",
    channel: "Walk-in Pickup",
    product: "Graham Crunch Mini Cup (8oz)",
    cupsSold: 22,
    unitPrice: 85,
    totalRevenue: 1870,
    batchCode: "BATCH-NOV05-A",
  },
  {
    id: "sale-105",
    date: "Nov 4, 2026",
    channel: "Instagram DM",
    product: "Classic Strawberry Graham Cup (12oz)",
    cupsSold: 45,
    unitPrice: 120,
    totalRevenue: 5400,
    batchCode: "BATCH-NOV04-A",
  },
  {
    id: "sale-106",
    date: "Nov 3, 2026",
    channel: "TikTok Shop",
    product: "Double Cream Blush Deluxe (16oz)",
    cupsSold: 31,
    unitPrice: 160,
    totalRevenue: 4960,
    batchCode: "BATCH-NOV03-B",
  },
];

/* ==========================================================================
   3. Inventory Mock Data
   ========================================================================== */

export const MOCK_INVENTORY_ITEMS: InventoryItem[] = [
  {
    id: "inv-001",
    sku: "RM-GRAHAM-01",
    name: "Golden Honey Graham Crackers (Crushed)",
    category: "Ingredients",
    currentStock: 18.5,
    unit: "kg",
    reorderPoint: 8.0,
    maxCapacity: 35.0,
    status: "In Stock",
    shelfLife: "90 days (dry storage)",
    batchNumber: "LOT-GH-9912",
  },
  {
    id: "inv-002",
    sku: "RM-CREAM-02",
    name: "Chilled Sweet Dairy Cream Filling",
    category: "Ingredients",
    currentStock: 9.4,
    unit: "kg",
    reorderPoint: 12.0,
    maxCapacity: 30.0,
    status: "Reorder Soon",
    shelfLife: "72 hours chilled (Nov 9)",
    batchNumber: "LOT-CR-1105",
  },
  {
    id: "inv-003",
    sku: "RM-STRAW-03",
    name: "Fresh Strawberry Compote & Slices",
    category: "Ingredients",
    currentStock: 6.8,
    unit: "kg",
    reorderPoint: 5.0,
    maxCapacity: 20.0,
    status: "In Stock",
    shelfLife: "48 hours chilled (Nov 8)",
    batchNumber: "LOT-SB-204",
  },
  {
    id: "inv-004",
    sku: "PKG-CUP12-04",
    name: "Transparent PET Dessert Cups (12oz)",
    category: "Packaging",
    currentStock: 180,
    unit: "pcs",
    reorderPoint: 250,
    maxCapacity: 1000,
    status: "Critical",
    shelfLife: "Non-perishable",
    batchNumber: "LOT-CP-440",
  },
  {
    id: "inv-005",
    sku: "PKG-CUP16-05",
    name: "Transparent PET Deluxe Cups (16oz)",
    category: "Packaging",
    currentStock: 420,
    unit: "pcs",
    reorderPoint: 150,
    maxCapacity: 800,
    status: "In Stock",
    shelfLife: "Non-perishable",
    batchNumber: "LOT-CP-441",
  },
  {
    id: "inv-006",
    sku: "PKG-DOME-06",
    name: "Airtight Clear Dome Lids (Universal)",
    category: "Packaging",
    currentStock: 560,
    unit: "pcs",
    reorderPoint: 300,
    maxCapacity: 1500,
    status: "In Stock",
    shelfLife: "Non-perishable",
    batchNumber: "LOT-DL-882",
  },
  {
    id: "inv-007",
    sku: "FG-CLASSIC-07",
    name: "Finished Classic Strawberry Graham Cups",
    category: "Finished Goods",
    currentStock: 42,
    unit: "cups",
    reorderPoint: 20,
    maxCapacity: 120,
    status: "In Stock",
    shelfLife: "24 hours (ready for pickup)",
    batchNumber: "BATCH-NOV06-A",
  },
];

/* ==========================================================================
   4. Materials / Recipes (Bill of Materials)
   ========================================================================== */

export const MOCK_RECIPES: RecipeBOM[] = [
  {
    id: "bom-12oz",
    productName: "Classic Strawberry Graham Cup",
    cupSize: "12oz Transparent Cup",
    yieldPerBatch: "1 Finished Cup",
    retailPrice: "₱120.00",
    estimatedCost: "₱42.50",
    margin: "64.6%",
    materials: [
      { ingredient: "Crushed Graham Crackers", quantity: "40g", unitCost: "₱0.18/g", subtotal: "₱7.20" },
      { ingredient: "Sweet Dairy Cream Blend", quantity: "90g", unitCost: "₱0.24/g", subtotal: "₱21.60" },
      { ingredient: "Strawberry Compote Topping", quantity: "30g", unitCost: "₱0.28/g", subtotal: "₱8.40" },
      { ingredient: "12oz Clear PET Cup + Dome Lid", quantity: "1 set", unitCost: "₱4.80/ea", subtotal: "₱4.80" },
      { ingredient: "Dessert Spoon & Seal Sticker", quantity: "1 set", unitCost: "₱0.50/ea", subtotal: "₱0.50" },
    ],
  },
  {
    id: "bom-16oz",
    productName: "Double Cream Blush Deluxe",
    cupSize: "16oz Transparent Cup",
    yieldPerBatch: "1 Finished Cup",
    retailPrice: "₱160.00",
    estimatedCost: "₱58.20",
    margin: "63.6%",
    materials: [
      { ingredient: "Crushed Graham Crackers", quantity: "55g", unitCost: "₱0.18/g", subtotal: "₱9.90" },
      { ingredient: "Sweet Dairy Cream Blend", quantity: "130g", unitCost: "₱0.24/g", subtotal: "₱31.20" },
      { ingredient: "Strawberry Slices & Glaze", quantity: "45g", unitCost: "₱0.28/g", subtotal: "₱12.60" },
      { ingredient: "16oz Clear PET Cup + Dome Lid", quantity: "1 set", unitCost: "₱5.00/ea", subtotal: "₱5.00" },
      { ingredient: "Dessert Spoon & Seal Sticker", quantity: "1 set", unitCost: "₱0.50/ea", subtotal: "₱0.50" },
    ],
  },
  {
    id: "bom-8oz",
    productName: "Graham Crunch Mini Cup",
    cupSize: "8oz Transparent Cup",
    yieldPerBatch: "1 Finished Cup",
    retailPrice: "₱85.00",
    estimatedCost: "₱31.10",
    margin: "63.4%",
    materials: [
      { ingredient: "Crushed Graham Crackers", quantity: "30g", unitCost: "₱0.18/g", subtotal: "₱5.40" },
      { ingredient: "Sweet Dairy Cream Blend", quantity: "60g", unitCost: "₱0.24/g", subtotal: "₱14.40" },
      { ingredient: "Strawberry Sauce Swirl", quantity: "20g", unitCost: "₱0.28/g", subtotal: "₱5.60" },
      { ingredient: "8oz Clear PET Cup + Flat Lid", quantity: "1 set", unitCost: "₱4.20/ea", subtotal: "₱4.20" },
      { ingredient: "Mini Spoon & Sticker", quantity: "1 set", unitCost: "₱0.50/ea", subtotal: "₱0.50" },
    ],
  },
  {
    id: "bom-bundle",
    productName: "Berry Blush Celebration Pack",
    cupSize: "Bundle (6x 12oz Cups)",
    yieldPerBatch: "6 Cups + Carrier Box",
    retailPrice: "₱680.00",
    estimatedCost: "₱272.00",
    margin: "60.0%",
    materials: [
      { ingredient: "6x Classic 12oz Dessert Cups", quantity: "6 units", unitCost: "₱42.50/ea", subtotal: "₱255.00" },
      { ingredient: "6-Cup Kraft Window Carrier Box", quantity: "1 box", unitCost: "₱14.00/ea", subtotal: "₱14.00" },
      { ingredient: "Pink Satin Ribbon & Brand Tag", quantity: "1 set", unitCost: "₱3.00/ea", subtotal: "₱3.00" },
    ],
  },
];

/* ==========================================================================
   5. Suppliers Mock Data
   ========================================================================== */

export const MOCK_SUPPLIERS: SupplierProfile[] = [
  {
    id: "sup-01",
    vendorName: "Valley Dairy Fresh Farms",
    category: "Dairy & Creams",
    contactPerson: "Elena Santos",
    email: "elena@valleydairy.ph",
    phone: "+63 917 442 8891",
    leadTimeDays: 1,
    minimumOrder: "10 kg",
    reliabilityScore: "98.5%",
    status: "Preferred",
  },
  {
    id: "sup-02",
    vendorName: "Golden Crust Wholesale Bakery",
    category: "Bakery Ingredients",
    contactPerson: "Carlos Mercado",
    email: "orders@goldencrust.com",
    phone: "+63 920 119 5532",
    leadTimeDays: 2,
    minimumOrder: "20 kg",
    reliabilityScore: "96.0%",
    status: "Active",
  },
  {
    id: "sup-03",
    vendorName: "CrystalPack Food Containers Co.",
    category: "Cup Packaging",
    contactPerson: "Melissa Tan",
    email: "sales@crystalpack.ph",
    phone: "+63 918 732 1109",
    leadTimeDays: 4,
    minimumOrder: "500 pcs",
    reliabilityScore: "94.2%",
    status: "Preferred",
  },
  {
    id: "sup-04",
    vendorName: "Highland Berry Growers Cooperative",
    category: "Fruit & Compotes",
    contactPerson: "Pastor Dizon",
    email: "coop@highlandberry.ph",
    phone: "+63 922 884 6610",
    leadTimeDays: 2,
    minimumOrder: "15 kg",
    reliabilityScore: "97.0%",
    status: "Active",
  },
];

/* ==========================================================================
   6. Purchase Orders Mock Data
   ========================================================================== */

export const MOCK_PURCHASE_ORDERS: PurchaseOrderRecord[] = [
  {
    id: "po-2026-088",
    poNumber: "PO-2026-088",
    vendor: "CrystalPack Food Containers Co.",
    orderDate: "Nov 4, 2026",
    expectedDelivery: "Nov 7, 2026",
    itemsSummary: "500x 12oz PET Cups, 500x Dome Lids",
    totalCost: "₱2,400.00",
    status: "In Transit",
    authorizedBy: "Purchasing Staff",
  },
  {
    id: "po-2026-089",
    poNumber: "PO-2026-089",
    vendor: "Valley Dairy Fresh Farms",
    orderDate: "Nov 6, 2026",
    expectedDelivery: "Nov 8, 2026",
    itemsSummary: "15 kg Chilled Dairy Sweet Cream",
    totalCost: "₱3,600.00",
    status: "Pending Approval",
    authorizedBy: "Owner / Demand Planner",
  },
  {
    id: "po-2026-087",
    poNumber: "PO-2026-087",
    vendor: "Golden Crust Wholesale Bakery",
    orderDate: "Nov 2, 2026",
    expectedDelivery: "Nov 4, 2026",
    itemsSummary: "25 kg Crushed Honey Graham Crackers",
    totalCost: "₱4,500.00",
    status: "Completed",
    authorizedBy: "Purchasing Staff",
  },
  {
    id: "po-2026-086",
    poNumber: "PO-2026-086",
    vendor: "Highland Berry Growers Cooperative",
    orderDate: "Oct 30, 2026",
    expectedDelivery: "Nov 2, 2026",
    itemsSummary: "20 kg Strawberry Compote & IQF Slices",
    totalCost: "₱5,600.00",
    status: "Received",
    authorizedBy: "Owner / Demand Planner",
  },
];

/* ==========================================================================
   7. Promotions & Calendar Overrides
   ========================================================================== */

export const MOCK_PROMOTIONS: PromotionEvent[] = [
  {
    id: "promo-01",
    eventName: "Campus Sports Festival Weekend",
    dateRange: "Nov 14 - Nov 16, 2026",
    demandSurgeMultiplier: "+60% Surge",
    targetProduct: "Graham Crunch Mini (8oz) & Classic (12oz)",
    notes: "High school campus fair across the street. Pre-stage 250 additional cups.",
    status: "Upcoming",
  },
  {
    id: "promo-02",
    eventName: "Black Friday Dessert Bundle Rush",
    dateRange: "Nov 27 - Nov 29, 2026",
    demandSurgeMultiplier: "+45% Surge",
    targetProduct: "Berry Blush Celebration Pack (6-Cup)",
    notes: "Social media flash pre-order promo with 10% bundle discount code.",
    status: "Upcoming",
  },
  {
    id: "promo-03",
    eventName: "Valentine's & Sweet Treats Season",
    dateRange: "Feb 10 - Feb 15, 2027",
    demandSurgeMultiplier: "+85% Surge",
    targetProduct: "All Variants (Special Pink Ribbon Edition)",
    notes: "Peak annual demand event. Packaging supplier contract PO must be confirmed 3 weeks prior.",
    status: "Draft",
  },
];

/* ==========================================================================
   8. Customer Orders (Encoded from Social Media)
   ========================================================================== */

export const MOCK_CUSTOMER_ORDERS: CustomerOrderRecord[] = [
  {
    id: "ord-881",
    orderCode: "ORD-BB-881",
    customerName: "Jessica Alcantara",
    channel: "Instagram",
    itemsOrdered: "4x Classic 12oz, 2x Deluxe 16oz",
    cupCount: 6,
    orderTotal: "₱800.00",
    scheduledPickup: "Today, 3:30 PM",
    status: "Ready for Pickup",
  },
  {
    id: "ord-882",
    orderCode: "ORD-BB-882",
    customerName: "Mark Anthony Reyes",
    channel: "TikTok",
    itemsOrdered: "1x Celebration Pack (6-Cup Bundle)",
    cupCount: 6,
    orderTotal: "₱680.00",
    scheduledPickup: "Today, 5:00 PM",
    status: "In Preparation",
  },
  {
    id: "ord-883",
    orderCode: "ORD-BB-883",
    customerName: "Sophia Grace Tan",
    channel: "Facebook",
    itemsOrdered: "6x Graham Crunch Mini 8oz",
    cupCount: 6,
    orderTotal: "₱510.00",
    scheduledPickup: "Tomorrow, 11:00 AM",
    status: "New",
  },
  {
    id: "ord-884",
    orderCode: "ORD-BB-884",
    customerName: "David Lee",
    channel: "Direct Phone",
    itemsOrdered: "2x Deluxe 16oz",
    cupCount: 2,
    orderTotal: "₱320.00",
    scheduledPickup: "Nov 6 (Completed)",
    status: "Fulfilled",
  },
];

/* ==========================================================================
   9. Reports & Supply Chain Analytics
   ========================================================================== */

export const MOCK_REPORT_METRICS: ReportMetric[] = [
  {
    id: "rep-01",
    metric: "Forecast Accuracy (1 - MAPE)",
    currentValue: "92.4%",
    targetValue: "> 90.0%",
    variance: "+2.4%",
    health: "Optimal",
    description: "Mean Absolute Percentage Error comparing predicted 7-day sales vs actual fulfilled orders.",
  },
  {
    id: "rep-02",
    metric: "Stockout Frequency Rate",
    currentValue: "1.2%",
    targetValue: "< 2.0%",
    variance: "-0.8%",
    health: "Healthy",
    description: "Percentage of customer order requests rejected due to insufficient cup stock or ingredient shortage.",
  },
  {
    id: "rep-03",
    metric: "Perishable Dairy Spoilage Rate",
    currentValue: "2.1%",
    targetValue: "< 3.0%",
    variance: "-0.9%",
    health: "Healthy",
    description: "Unused expired dairy cream batches discarded past the 72-hour chilled shelf-life window.",
  },
  {
    id: "rep-04",
    metric: "Supplier On-Time Delivery (OTD)",
    currentValue: "96.8%",
    targetValue: "> 95.0%",
    variance: "+1.8%",
    health: "Optimal",
    description: "Percentage of ingredient and packaging shipments arriving within confirmed vendor lead times.",
  },
  {
    id: "rep-05",
    metric: "Weekly Inventory Turns",
    currentValue: "3.4 turns",
    targetValue: "3.0 turns",
    variance: "+0.4",
    health: "Optimal",
    description: "Rapid velocity of fresh graham cracker and fruit topping ingredients cycling through production.",
  },
];

/* ==========================================================================
   10. Internal Staff Users & Roles (RBAC)
   ========================================================================== */

export const MOCK_STAFF_USERS: SystemStaffUser[] = [
  {
    id: "usr-01",
    fullName: "Katrina Villanueva",
    username: "katrina.v",
    role: "Owner / Demand Planner",
    department: "Executive & Planning",
    status: "Active",
    lastLogin: "Today, 8:15 AM",
    permissionsScope: "Full Access: SCM Forecasting, Promotional Multipliers, Financials, Recipe Engineering",
  },
  {
    id: "usr-02",
    fullName: "Rafael Mendoza",
    username: "rafael.m",
    role: "Inventory Staff",
    department: "Warehouse & Kitchen",
    status: "On Shift",
    lastLogin: "Today, 7:00 AM",
    permissionsScope: "Stock Count Logging, Expiry Tracking, Finished Dessert Batch Check-in, Wastage Audits",
  },
  {
    id: "usr-03",
    fullName: "Beatriz Lim",
    username: "beatriz.l",
    role: "Purchasing Staff",
    department: "Procurement & Vendor Ops",
    status: "Active",
    lastLogin: "Today, 9:20 AM",
    permissionsScope: "PO Generation, Supplier Lead-Time Management, Inbound Delivery Reception, Cost Reconciliations",
  },
  {
    id: "usr-04",
    fullName: "Joshua De Vera",
    username: "joshua.d",
    role: "Order Staff",
    department: "Social Sales & Fulfillment",
    status: "On Shift",
    lastLogin: "Today, 10:05 AM",
    permissionsScope: "Encoding Social Orders (IG/TikTok/FB), Order Preparation Status, Customer Pickup Dispatch",
  },
  {
    id: "usr-05",
    fullName: "Admin System Console",
    username: "sysadmin",
    role: "Administrator",
    department: "IT Infrastructure",
    status: "Active",
    lastLogin: "Yesterday, 11:45 PM",
    permissionsScope: "User Role Assignment, Audit Trail Logs, Database Sync & Security Governance",
  },
];

