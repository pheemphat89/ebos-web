/**
 * Supabase schema types — hand-written to mirror schema-01-core.sql.
 *
 * Ideally these are generated:
 *
 *   npx supabase gen types typescript --project-id <id> \
 *     > src/database/types/database.types.ts
 *
 * They are written by hand here because generation needs a database
 * access token this project does not have configured, and typing every
 * query as `Record<string, unknown>` would push a cast into every call
 * site — which is not "untyped", it is "wrongly typed with extra steps".
 *
 * If you change schema-01-core.sql, change this file in the same commit.
 * They will drift the moment you don't.
 *
 * `Relationships: []` and `Functions` are required by supabase-js's
 * generic constraints; omitting either silently collapses `.from(...)`
 * results to `never` instead of raising an error where you can see it.
 *
 * EVERY ROW TYPE BELOW IS A `type`, NOT AN `interface`. This is load
 * bearing. supabase-js constrains each table's Row to
 * `Record<string, unknown>`, and TypeScript gives an implicit index
 * signature to type aliases but NOT to interfaces — so an interface Row
 * fails the constraint. It does not fail loudly: the schema falls back to
 * `never`, and every `.select()` result and `.insert()` argument in the
 * codebase becomes `never` at once, hundreds of lines from the cause.
 * If you add a table here, declare its row with `type`.
 */

type Table<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};

/** Postgres `numeric` arrives as a JS number through PostgREST's JSON. */
type Num = number;

export type SalesOrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

export type PoStatus = "draft" | "ordered" | "closed" | "cancelled";
export type ReceiveStatus = "not_received" | "partial" | "complete" | "over" | "short";
export type LedgerKind = "ar" | "ap";
export type LedgerStatus = "open" | "partial" | "paid" | "overdue" | "void";
export type PlanScenario = "budget" | "forecast";
export type CostCenterKind = "revenue" | "expense";
export type InventoryMovementType = "opening" | "purchase" | "sale" | "adjustment" | "return";
export type InventoryModel = "FIFO" | "FEFO" | "LIFO" | "AVERAGE";

export type LookupRow = {
  id: string;
  code: string;
  name_en: string;
  name_th: string;
  sort_order: number;
  created_at: string;
}

export type BranchRow = {
  id: string;
  code: string;
  name_en: string;
  name_th: string;
  is_default: boolean;
  created_at: string;
}

export type SupplierRow = {
  id: string;
  code: string;
  name: string;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  tax_id: string | null;
  payment_terms_days: number;
  currency: string;
  register_date: string;
  status: "active" | "inactive";
  created_at: string;
}

/**
 * Spelled out rather than `LookupRow & { kind }`, for the same reason
 * every row type below is a `type` and not an `interface` — see the note
 * at the top of the file.
 */
export type CostCenterRow = {
  id: string;
  code: string;
  name_en: string;
  name_th: string;
  sort_order: number;
  created_at: string;
  kind: CostCenterKind;
  /**
   * schema-06-pnl.sql. Optional because a database that has only had
   * schema-01 applied returns rows without the column at all, and the P&L
   * falls back to a code-based default rather than refusing to render.
   * See features/pnl/types/pnl-groups.ts.
   */
  pnl_group?: string | null;
};

export type ProductRow = {
  id: string;
  sku: string;
  barcode: string | null;
  model_name: string;
  product_name: string;
  description: string | null;
  category_id: string | null;
  division_id: string | null;
  unit_id: string | null;
  supplier_id: string | null;
  inventory_model: InventoryModel;
  rrp_price_incvat: Num;
  standard_cost_exvat: Num;
  reorder_point: Num;
  mfd: string | null;
  exp: string | null;
  is_premium: boolean;
  status: "active" | "archived";
  created_at: string;
  updated_at: string;
}

export type CustomerRow = {
  id: string;
  member_id: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  tax_id: string | null;
  branch_id: string | null;
  addr_line1: string | null;
  addr_line2: string | null;
  subdistrict: string | null;
  district: string | null;
  province: string | null;
  postcode: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export type SalesOrderRow = {
  id: string;
  order_no: string;
  external_order_id: string | null;
  order_date: string;
  order_time: string | null;
  channel: string;
  branch_id: string | null;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string | null;
  customer_tax_id: string | null;
  member_id: string | null;
  ship_line1: string | null;
  ship_line2: string | null;
  ship_subdistrict: string | null;
  ship_district: string | null;
  ship_province: string | null;
  ship_postcode: string | null;
  status: SalesOrderStatus;
  payment_method: string | null;
  promotion_id: string | null;
  tracking_no: string | null;
  shipping_charge_incvat: Num;
  coupon_discount_incvat: Num;
  platform_discount_incvat: Num;
  member_discount_incvat: Num;
  point_discount_incvat: Num;
  point_redeem: number;
  grand_total_incvat: Num | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export type SalesOrderLineRow = {
  id: string;
  sales_order_id: string;
  line_no: number;
  product_id: string | null;
  sku: string;
  product_name: string;
  quantity: Num;
  rrp_price_incvat: Num;
  unit_price_incvat: Num;
  product_discount_incvat: Num;
  line_total_incvat: Num;
  unit_cost_exvat: Num;
}

export type PurchaseOrderRow = {
  id: string;
  po_no: string;
  supplier_id: string;
  order_date: string;
  expected_date: string | null;
  received_date: string | null;
  po_status: PoStatus;
  receive_status: ReceiveStatus;
  payment_terms_days: number;
  currency: string;
  freight_cost_exvat: Num;
  duty_cost_exvat: Num;
  other_cost_exvat: Num;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export type PurchaseOrderLineRow = {
  id: string;
  purchase_order_id: string;
  line_no: number;
  product_id: string;
  quantity_ordered: Num;
  quantity_received: Num;
  unit_cost_exvat: Num;
}

export type InventoryMovementRow = {
  id: string;
  product_id: string;
  moved_at: string;
  movement_type: InventoryMovementType;
  quantity_delta: Num;
  unit_cost_exvat: Num;
  reference: string | null;
  note: string | null;
  created_at: string;
}

export type ExpenseRow = {
  id: string;
  doc_no: string;
  expense_date: string;
  cost_center_id: string;
  supplier_id: string | null;
  description: string;
  amount_exvat: Num;
  vat_amount: Num;
  status: "draft" | "posted" | "void";
  created_at: string;
}

export type LedgerEntryRow = {
  id: string;
  kind: LedgerKind;
  doc_no: string;
  issue_date: string;
  due_date: string;
  counterparty: string;
  channel: string | null;
  sales_order_id: string | null;
  purchase_order_id: string | null;
  expense_id: string | null;
  amount: Num;
  paid_amount: Num;
  /** Generated column — read-only, never in an Insert. */
  outstanding: Num;
  status: LedgerStatus;
  note: string | null;
  created_at: string;
}

export type PlanLineRow = {
  id: string;
  scenario: PlanScenario;
  year: number;
  month: number;
  cost_center_id: string;
  amount: Num;
  note: string | null;
  created_at: string;
}

export type AppSettingRow = {
  key: string;
  value: string;
  description: string | null;
  updated_at: string;
}

/** schema-04-psi.sql. Cover is measured in weeks of sales, not units. */
export type PsiCategorySettingRow = {
  category_id: string;
  min_cover_weeks: Num;
  target_cover_weeks: Num;
  over_cover_weeks: Num;
  exp_alert_days: number;
  updated_at: string;
}

/**
 * A hand-keyed week of intent. Rows exist only for weeks somebody has
 * touched, so a missing row means "not planned" — which the report shows
 * differently from a planned zero.
 */
export type PsiPlanWeekRow = {
  id: string;
  product_id: string;
  /** Always a Monday; the database enforces it. */
  week_start: string;
  planned_purchase: Num;
  planned_sale: Num;
  /** Set once the planned purchase has been turned into a PO draft. */
  purchase_order_id: string | null;
  note: string | null;
  updated_at: string;
}

/** schema-05-purchasing.sql. */
export type PurchaseReturnReason =
  | "damaged"
  | "wrong_item"
  | "quality"
  | "expired"
  | "over_delivery"
  | "other";

export type PurchaseReturnStatus = "raised" | "sent" | "credited" | "rejected";

/**
 * Goods sent back. Never reduces the line's quantity_received — what
 * arrived, arrived; this is the second event that nets it out again.
 */
export type PurchaseReturnRow = {
  id: string;
  return_no: string;
  purchase_order_id: string;
  purchase_order_line_id: string;
  product_id: string;
  quantity: Num;
  unit_cost_exvat: Num;
  reason: PurchaseReturnReason;
  note: string | null;
  return_date: string;
  status: PurchaseReturnStatus;
  created_at: string;
  updated_at: string;
}

/** Append-only. author_email is a snapshot, not a live lookup. */
export type PurchaseOrderCommentRow = {
  id: string;
  purchase_order_id: string;
  body: string;
  author_id: string | null;
  author_email: string | null;
  created_at: string;
}

export type UserRoleRow = {
  user_id: string;
  role: "staff" | "manager" | "owner";
  created_at: string;
  updated_at: string;
}

export type Database = {
  public: {
    Tables: {
      categories: Table<LookupRow>;
      divisions: Table<LookupRow>;
      units: Table<LookupRow>;
      branches: Table<BranchRow>;
      suppliers: Table<SupplierRow>;
      cost_centers: Table<CostCenterRow>;
      products: Table<ProductRow>;
      customers: Table<CustomerRow>;
      sales_orders: Table<SalesOrderRow>;
      sales_order_lines: Table<SalesOrderLineRow>;
      purchase_orders: Table<PurchaseOrderRow>;
      purchase_order_lines: Table<PurchaseOrderLineRow>;
      inventory_movements: Table<InventoryMovementRow>;
      expenses: Table<ExpenseRow>;
      ledger_entries: Table<LedgerEntryRow>;
      plan_lines: Table<PlanLineRow>;
      app_settings: Table<AppSettingRow>;
      psi_category_settings: Table<PsiCategorySettingRow>;
      psi_plan_weeks: Table<PsiPlanWeekRow>;
      purchase_returns: Table<PurchaseReturnRow>;
      purchase_order_comments: Table<PurchaseOrderCommentRow>;
      user_roles: Table<UserRoleRow>;
    };
    Views: Record<string, { Row: Record<string, unknown>; Relationships: [] }>;
    Functions: Record<string, never>;
  };
}
