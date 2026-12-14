export type StaffRoleType =
  | "Owner / Demand Planner"
  | "Inventory Staff"
  | "Purchasing Staff"
  | "Order Staff"
  | "Administrator"
  | "Supplier"
  | "Customer";

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: StaffRoleType;
  supplierId: string | null;
  department: string;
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
  badgeType: "neutral" | "warning" | "alert" | "info" | "emerald";
  metricDetail: string;
  iconType: "cup" | "shortage" | "slow" | "purchase";
  formulaBadge?: string;
  accentType?: "berry" | "rose" | "amber" | "blue";
}

export interface PlanningActionItem {
  id: string;
  label: string;
  description: string;
  previewTitle: string;
  operationalDetail: string;
  keyCheckpoints: string[];
  targetTab?: string;
}

export interface ProductRecord {
  id: string;
  sku: string;
  name: string;
  variant: string;
  cupSize: string;
  categoryTag: string;
  unitPrice: number;
  isActive: boolean;
}

export interface MaterialRecord {
  id: string;
  sku: string;
  name: string;
  category: "Ingredients" | "Packaging" | "Finished Goods";
  unit: string;
  onHandQty: number;
  reservedQty: number;
  availableQty: number;
  reorderPoint: number;
  maxCapacity: number;
  unitCost: number;
  shelfLifeDays: number | null;
  expiryDate: string | null;
  batchNumber: string | null;
  supplierId: string | null;
  supplierName: string | null;
  isSlowMoving: boolean;
  status: "In Stock" | "Reorder Soon" | "Critical";
}

export interface RecipeItemRecord {
  id: string;
  productId: string;
  materialId: string;
  materialName: string;
  materialUnit: string;
  unitCost: number;
  qtyPerCup: number;
  subtotal: number;
  notes: string | null;
}

export interface ProductRecipeGroup {
  product: ProductRecord;
  items: RecipeItemRecord[];
  estimatedCost: number;
  marginPercent: number;
}

export interface SupplierRecord {
  id: string;
  vendorName: string;
  category: "Dairy & Creams" | "Bakery Ingredients" | "Fruit & Compotes" | "Cup Packaging";
  contactPerson: string;
  email: string;
  phone: string;
  leadTimeDays: number;
  minimumOrderQty: number;
  unit: string;
  status: "Preferred" | "Active" | "Backup";
}

export interface OrderItemRecord {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerUserId: string | null;
  customerName: string;
  channel: "Instagram" | "TikTok" | "Facebook" | "Direct Phone" | "Customer Portal";
  scheduledPickup: string | null;
  status:
    | "New"
    | "Pending Stock"
    | "Confirmed"
    | "In Preparation"
    | "Ready for Pickup"
    | "Fulfilled"
    | "Cancelled";
  totalAmount: number;
  shortageNote: string | null;
  createdAt: string;
  fulfilledAt: string | null;
  items: OrderItemRecord[];
}

export interface PurchaseOrderItemRecord {
  id: string;
  materialId: string;
  materialName: string;
  materialUnit: string;
  orderedQty: number;
  receivedQty: number;
  unitCost: number;
}

export interface PurchaseOrderRecord {
  id: string;
  poNumber: string;
  supplierId: string;
  vendorName: string;
  leadTimeDays: number;
  status:
    | "Pending Approval"
    | "Approved"
    | "Dispatched"
    | "Partially Received"
    | "Completed"
    | "Cancelled";
  orderDate: string;
  expectedDelivery: string | null;
  totalCost: number;
  notes: string | null;
  items: PurchaseOrderItemRecord[];
}

export interface StockMovementRecord {
  id: string;
  materialId: string;
  materialName: string;
  materialUnit: string;
  movementType:
    | "RESERVE"
    | "RELEASE"
    | "DEDUCT_PRODUCTION"
    | "RECEIPT_PO"
    | "ADJUSTMENT"
    | "SPOILAGE";
  qtyDelta: number;
  onHandAfter: number;
  reservedAfter: number;
  note: string | null;
  createdAt: string;
}

export interface PromotionRecord {
  id: string;
  eventName: string;
  startDate: string;
  endDate: string;
  surgeMultiplier: number;
  targetProductId: string | null;
  targetProductName: string | null;
  status: "Draft" | "Upcoming" | "Active" | "Archived";
  notes: string | null;
}

export interface DemandForecastRow {
  productId: string;
  productName: string;
  categoryTag: string;
  recipeSummary: string;
  operatingDaysCount: number;
  last7dUnits: number;
  dailyMovingAvg: number;
  next7dPredictedUnits: number;
  adjusted7dUnits: number;
  promoId: string | null;
  confidenceStatus: "Verified 7-Day Window" | "Provisional / Low Confidence";
}

export interface ForecastAccuracyRow {
  forecastDate: string;
  periodEndDate: string;
  productId: string;
  productName: string;
  predictedUnits: number;
  actualUnits: number;
  varianceUnits: number;
  accuracyPct: number | null;
}

export interface ReportTotals {
  totalOrders: number;
  stockoutOrders: number;
  totalPos: number;
  completedPos: number;
  spoilageLogs: number;
  spoilageUnits: number;
}

export interface MaterialGapRow {
  materialId: string;
  materialName: string;
  unit: string;
  supplierId: string | null;
  supplierName: string | null;
  supplierLeadTimeDays: number | null;
  minimumOrderQty: number;
  unitCost: number;
  requiredQty: number;
  onHandQty: number;
  reservedQty: number;
  incomingPoQty: number;
  projectedAvailableQty: number;
  shortageQty: number;
  shelfLifeDays: number | null;
  advisoryOrderQty: number;
  lateRisk: boolean;
}

export interface StaffUserRecord {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: StaffRoleType;
  roleId: number;
  supplierId: string | null;
  department: string;
  status: "Active" | "On Shift" | "Away" | "Inactive";
  lastLoginAt: string | null;
  permissionsScope: string;
}

export interface RoleOption {
  id: number;
  name: StaffRoleType;
  scopeDescription: string;
}

export interface DashboardWorkspaceData {
  currentUser: AuthenticatedUser;
  products: ProductRecord[];
  materials: MaterialRecord[];
  recipes: ProductRecipeGroup[];
  suppliers: SupplierRecord[];
  orders: OrderRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  stockMovements: StockMovementRecord[];
  promotions: PromotionRecord[];
  forecasts: DemandForecastRow[];
  forecastAccuracy: ForecastAccuracyRow[];
  reportTotals: ReportTotals;
  materialGaps: MaterialGapRow[];
  users: StaffUserRecord[];
  roles: RoleOption[];
  operatingDaysCount: number;
  confidenceStatus: "Verified 7-Day Window" | "Provisional / Low Confidence";
  activePromoId: string | null;
  activePromoLabel: string | null;
}
