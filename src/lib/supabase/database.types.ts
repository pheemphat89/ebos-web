/**
 * This file should be generated, not hand-written:
 *   npx supabase gen types typescript --project-id <id> > src/lib/supabase/database.types.ts
 *
 * The shape below is hand-authored to keep this codebase compiling and
 * type-safe until that command is run against the real project, and
 * mirrors schema.sql in the project root. Replace this entire file with
 * the generated output once you have Supabase CLI access — do not
 * maintain both by hand, they will drift.
 *
 * Every table/view below carries `Relationships: []` and every schema
 * carries `Functions: {}` because @supabase/supabase-js's generic
 * constraints (GenericTable / GenericSchema in postgrest-js) require
 * those fields to be present — omitting them silently collapses every
 * `.from(...)` call's inferred type to `never` instead of raising an
 * error at the call site.
 */

export type PlanId = "ant" | "bee" | "bever";

// Mirrors src/domain/ingestion/stream.types.ts. Declared locally rather
// than imported for the same reason PlanId is: this file stands in for
// generated output, which can never import from application code.
export type ExecutionStream =
  | "sales_record"
  | "purchasing"
  | "inventory_adjustment"
  | "online_ad"
  | "social_media"
  | "customer_service";

export type InputMethod = "manual" | "csv" | "google_sheet" | "api" | "pos" | "meta" | "line";

export interface Database {
  public: {
    Tables: {
      companies: {
        Row: {
          id: string;
          name: string;
          plan_id: PlanId;
          plan_started_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          plan_id?: PlanId;
          plan_started_at?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["companies"]["Insert"]>;
        Relationships: [];
      };
      brands: {
        Row: { id: string; company_id: string; name: string; status: "active" | "frozen"; created_at: string };
        Insert: { id?: string; company_id: string; name: string; status?: "active" | "frozen"; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["brands"]["Insert"]>;
        Relationships: [];
      };
      branches: {
        Row: { id: string; company_id: string; brand_id: string; name: string; status: "active" | "frozen"; created_at: string };
        Insert: { id?: string; company_id: string; brand_id: string; name: string; status?: "active" | "frozen"; created_at?: string };
        Update: Partial<Database["public"]["Tables"]["branches"]["Insert"]>;
        Relationships: [];
      };
      user_company_roles: {
        Row: { user_id: string; company_id: string; role_id: string };
        Insert: { user_id: string; company_id: string; role_id: string };
        Update: Partial<Database["public"]["Tables"]["user_company_roles"]["Insert"]>;
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          company_id: string;
          sku: string;
          barcode: string | null;
          name: string;
          category: string | null;
          division: string | null;
          unit: string;
          inventory_model: "FIFO" | "FEFO" | "LIFO" | "AVERAGE";
          mfd: string | null;
          exp: string | null;
          selling_price: number | null;
          launch_date: string | null;
          eol_date: string | null;
          status: "active" | "archived";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          sku: string;
          barcode?: string | null;
          name: string;
          category?: string | null;
          division?: string | null;
          unit?: string;
          inventory_model?: "FIFO" | "FEFO" | "LIFO" | "AVERAGE";
          mfd?: string | null;
          exp?: string | null;
          selling_price?: number | null;
          launch_date?: string | null;
          eol_date?: string | null;
          status?: "active" | "archived";
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["products"]["Insert"]>;
        Relationships: [];
      };
      suppliers: {
        Row: {
          id: string;
          company_id: string;
          code: string | null;
          name: string;
          contact_name: string | null;
          email: string | null;
          phone: string | null;
          register_date: string;
          status: "active" | "archived";
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          code?: string | null;
          name: string;
          contact_name?: string | null;
          email?: string | null;
          phone?: string | null;
          register_date?: string;
          status?: "active" | "archived";
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["suppliers"]["Insert"]>;
        Relationships: [];
      };
      product_costs: {
        Row: {
          id: string;
          company_id: string;
          product_id: string;
          supplier_id: string | null;
          purchase_cost: number;
          freight_cost: number;
          duty_cost: number;
          handling_cost: number;
          overhead_cost: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          product_id: string;
          supplier_id?: string | null;
          purchase_cost?: number;
          freight_cost?: number;
          duty_cost?: number;
          handling_cost?: number;
          overhead_cost?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["product_costs"]["Insert"]>;
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          company_id: string;
          member_id: string | null;
          name: string;
          phone: string | null;
          shipping_address: string | null;
          zip_code: string | null;
          billing_address: string | null;
          tax_id: string | null;
          customer_branch_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          member_id?: string | null;
          name: string;
          phone?: string | null;
          shipping_address?: string | null;
          zip_code?: string | null;
          billing_address?: string | null;
          tax_id?: string | null;
          customer_branch_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["customers"]["Insert"]>;
        Relationships: [];
      };
      sales_orders: {
        Row: {
          id: string;
          company_id: string;
          order_no: string;
          customer_name: string;
          customer_id: string | null;
          status: "draft" | "confirmed" | "fulfilled" | "cancelled";
          order_date: string;
          order_time: string | null;
          channel: string | null;
          branch: string | null;
          promotion_id: string | null;
          shipping_charge_incvat: number;
          coupon_discount_incvat: number;
          platform_discount_incvat: number;
          member_discount_incvat: number;
          point_discount_incvat: number;
          point_redeem: number;
          grand_total_incvat: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          order_no: string;
          customer_name: string;
          customer_id?: string | null;
          status?: "draft" | "confirmed" | "fulfilled" | "cancelled";
          order_date?: string;
          order_time?: string | null;
          channel?: string | null;
          branch?: string | null;
          promotion_id?: string | null;
          shipping_charge_incvat?: number;
          coupon_discount_incvat?: number;
          platform_discount_incvat?: number;
          member_discount_incvat?: number;
          point_discount_incvat?: number;
          point_redeem?: number;
          grand_total_incvat?: number | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["sales_orders"]["Insert"]>;
        Relationships: [];
      };
      sales_order_lines: {
        Row: {
          id: string;
          company_id: string;
          sales_order_id: string;
          product_id: string;
          quantity: number;
          unit_price_incvat: number;
          rrp_price_incvat: number | null;
          product_discount_incvat: number;
        };
        Insert: {
          id?: string;
          company_id: string;
          sales_order_id: string;
          product_id: string;
          quantity: number;
          unit_price_incvat: number;
          rrp_price_incvat?: number | null;
          product_discount_incvat?: number;
        };
        Update: Partial<Database["public"]["Tables"]["sales_order_lines"]["Insert"]>;
        Relationships: [];
      };
      purchase_orders: {
        Row: {
          id: string;
          company_id: string;
          po_no: string;
          supplier_id: string;
          status: "draft" | "ordered" | "received" | "cancelled";
          order_date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          po_no: string;
          supplier_id: string;
          status?: "draft" | "ordered" | "received" | "cancelled";
          order_date?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["purchase_orders"]["Insert"]>;
        Relationships: [];
      };
      purchase_order_lines: {
        Row: {
          id: string;
          company_id: string;
          purchase_order_id: string;
          product_id: string;
          quantity: number;
          unit_cost: number;
        };
        Insert: {
          id?: string;
          company_id: string;
          purchase_order_id: string;
          product_id: string;
          quantity: number;
          unit_cost: number;
        };
        Update: Partial<Database["public"]["Tables"]["purchase_order_lines"]["Insert"]>;
        Relationships: [];
      };
      inventory_movements: {
        Row: {
          id: string;
          company_id: string;
          product_id: string;
          movement_type: "purchase" | "sale" | "adjustment";
          quantity_delta: number;
          reference: string | null;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          product_id: string;
          movement_type: "purchase" | "sale" | "adjustment";
          quantity_delta: number;
          reference?: string | null;
          note?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["inventory_movements"]["Insert"]>;
        Relationships: [];
      };
      marketing_campaigns: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          channel: string;
          start_date: string;
          end_date: string | null;
          budget: number;
          spend: number;
          attributed_revenue: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          channel: string;
          start_date: string;
          end_date?: string | null;
          budget?: number;
          spend?: number;
          attributed_revenue?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["marketing_campaigns"]["Insert"]>;
        Relationships: [];
      };
      agent_findings: {
        Row: {
          id: string;
          company_id: string;
          agent_id: "cfo" | "ceo" | "cmo" | "cdo" | "coo" | "chro" | "cto";
          finding_text: string;
          generated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          agent_id: "cfo" | "ceo" | "cmo" | "cdo" | "coo" | "chro" | "cto";
          finding_text: string;
          generated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["agent_findings"]["Insert"]>;
        Relationships: [];
      };
      data_connections: {
        Row: {
          id: string;
          company_id: string;
          stream: ExecutionStream;
          method: InputMethod;
          name: string;
          status: "active" | "paused" | "error";
          config: Record<string, string>;
          last_sync_at: string | null;
          last_error: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          stream: ExecutionStream;
          method: InputMethod;
          name: string;
          status?: "active" | "paused" | "error";
          config?: Record<string, string>;
          last_sync_at?: string | null;
          last_error?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["data_connections"]["Insert"]>;
        Relationships: [];
      };
      api_keys: {
        Row: {
          id: string;
          company_id: string;
          name: string;
          key_prefix: string;
          key_hash: string;
          last_used_at: string | null;
          revoked_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          name: string;
          key_prefix: string;
          key_hash: string;
          last_used_at?: string | null;
          revoked_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["api_keys"]["Insert"]>;
        Relationships: [];
      };
      ingestion_runs: {
        Row: {
          id: string;
          company_id: string;
          connection_id: string | null;
          stream: ExecutionStream;
          method: InputMethod;
          rows_received: number;
          rows_imported: number;
          rows_failed: number;
          error: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          connection_id?: string | null;
          stream: ExecutionStream;
          method: InputMethod;
          rows_received?: number;
          rows_imported?: number;
          rows_failed?: number;
          error?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["ingestion_runs"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: {
      v_company_usage: {
        Row: { company_id: string; brands: number; users: number; branches: number };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
  };
}
