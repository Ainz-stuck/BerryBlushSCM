export type StaffRoleType =
  | "Owner / Demand Planner"
  | "Inventory Staff"
  | "Purchasing Staff"
  | "Order Staff"
  | "Administrator";

export interface StaffRoleInfo {
  role: StaffRoleType;
  department: string;
  badge: string;
  responsibilities: string;
}

export interface NavItem {
  id: string;
  label: string;
  badge?: string;
  description: string;
  category:
    | "Planning & Analytics"
    | "Order & Sales Operations"
    | "Inventory & Bill of Materials"
    | "Procurement & Administration";
  icon:
    | "overview"
    | "forecast"
    | "sales"
    | "inventory"
    | "recipes"
    | "suppliers"
    | "purchaseOrders"
    | "promotions"
    | "orders"
    | "reports"
    | "users";
}

export interface KpiCardItem {
  id: string;
  title: string;
  value: string;
  subtitle: string;
  badgeText: string;
  badgeType: "neutral" | "warning" | "alert" | "info";
  metricDetail: string;
  iconType: "cup" | "shortage" | "slow" | "purchase";
  formulaBadge?: string;
  accentType?: "berry" | "rose" | "amber" | "blue";
}

export interface ProductForecastRow {
  id: string;
  productName: string;
  variant: string;
  cupSize: string;
  last7DaysSales: string;
  next7DaysForecast: string;
  statusNote: string;
  recipeSpecs: string;
}

export interface MaterialRecipeConversion {
  name: string;
  unit: string;
  usagePerCup: string;
  conversionFormula: string;
  stockStatus: string;
}

export interface ForecastReviewParams {
  eventName: string;
  forecastMethod: string;
  dataQualityStatus: string;
  dataQualityDetail: string;
  recipeMaterials: MaterialRecipeConversion[];
}

export interface PlanningActionItem {
  id: string;
  label: string;
  description: string;
  previewTitle: string;
  operationalDetail: string;
  keyCheckpoints: string[];
}

/* ==========================================================================
   Module-Specific Mock Data Interfaces
   ========================================================================== */

export interface SalesHistoryRecord {
  id: string;
  date: string;
  channel: "Instagram DM" | "TikTok Shop" | "Facebook Messenger" | "Walk-in Pickup";
  product: string;
  cupsSold: number;
  unitPrice: number;
  totalRevenue: number;
  batchCode: string;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: "Finished Goods" | "Ingredients" | "Packaging";
  currentStock: number;
  unit: string;
  reorderPoint: number;
  maxCapacity: number;
  status: "In Stock" | "Reorder Soon" | "Critical";
  shelfLife: string;
  batchNumber: string;
}

export interface RecipeBOMItem {
  ingredient: string;
  quantity: string;
  unitCost: string;
  subtotal: string;
}

export interface RecipeBOM {
  id: string;
  productName: string;
  cupSize: string;
  yieldPerBatch: string;
  retailPrice: string;
  estimatedCost: string;
  margin: string;
  materials: RecipeBOMItem[];
}

export interface SupplierProfile {
  id: string;
  vendorName: string;
  category: "Dairy & Creams" | "Bakery Ingredients" | "Fruit & Compotes" | "Cup Packaging";
  contactPerson: string;
  email: string;
  phone: string;
  leadTimeDays: number;
  minimumOrder: string;
  reliabilityScore: string;
  status: "Preferred" | "Active" | "Backup";
}

export interface PurchaseOrderRecord {
  id: string;
  poNumber: string;
  vendor: string;
  orderDate: string;
  expectedDelivery: string;
  itemsSummary: string;
  totalCost: string;
  status: "Pending Approval" | "In Transit" | "Received" | "Completed";
  authorizedBy: StaffRoleType;
}

export interface PromotionEvent {
  id: string;
  eventName: string;
  dateRange: string;
  demandSurgeMultiplier: string;
  targetProduct: string;
  notes: string;
  status: "Active" | "Upcoming" | "Draft";
}

export interface CustomerOrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  channel: "Instagram" | "TikTok" | "Facebook" | "Direct Phone";
  itemsOrdered: string;
  cupCount: number;
  orderTotal: string;
  scheduledPickup: string;
  status: "New" | "In Preparation" | "Ready for Pickup" | "Fulfilled";
}

export interface ReportMetric {
  id: string;
  metric: string;
  currentValue: string;
  targetValue: string;
  variance: string;
  health: "Healthy" | "Attention" | "Optimal";
  description: string;
}

export interface SystemStaffUser {
  id: string;
  fullName: string;
  username: string;
  role: StaffRoleType;
  department: string;
  status: "Active" | "On Shift" | "Away";
  lastLogin: string;
  permissionsScope: string;
}
