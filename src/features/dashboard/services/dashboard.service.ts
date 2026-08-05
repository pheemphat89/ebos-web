import "server-only";
import { getSalesOrders } from "@/features/sales/services/sales.service";
import { getPurchaseOrders } from "@/features/purchasing/services/purchasing.service";
import { getLedgerBook } from "@/features/ledger/services/ledger.service";
import { getProducts } from "@/features/catalog/services/catalog.service";
import { worst, type DataReadiness } from "@/database/services/query";

export interface DashboardData {
  totalRevenue: number;
  totalOrders: number;
  totalExpenses: number;
  netProfit: number;
  receivables: number;
  payables: number;
  topProducts: Array<{ name: string; revenue: number; units: number }>;
  recentOrders: Array<{
    id: string;
    customer: string;
    amount: number;
    status: string;
    date: string;
  }>;
  readiness: DataReadiness;
  message: string | null;
}

/**
 * Fetch all dashboard data for the owner overview
 */
export async function getDashboardData(
  fromDate?: string,
  toDate?: string
): Promise<DashboardData> {
  const filter: Record<string, string> = {};
  if (fromDate) filter.from = fromDate;
  if (toDate) filter.to = toDate;

  const [sales, purchases, ledger, products] = await Promise.all([
    getSalesOrders(filter),
    getPurchaseOrders(filter),
    getLedgerBook(filter),
    getProducts(),
  ]);

  const state = worst(
    { readiness: sales.readiness, message: sales.message },
    { readiness: purchases.readiness, message: purchases.message },
    { readiness: ledger.readiness, message: ledger.message },
    { readiness: products.readiness, message: products.message }
  );

  // Calculate totals from actual data
  const totalRevenue = sales.totalIncVat || 0;
  const totalOrders = sales.revenueOrderCount || 0;
  const totalExpenses = purchases.totalExVat || 0;
  const netProfit = totalRevenue - totalExpenses;

  // AR/AP totals - use outstanding amounts from ledger totals
  const receivables = (ledger.totals?.ar?.outstanding) || 0;
  const payables = (ledger.totals?.ap?.outstanding) || 0;

  // Top products by revenue - calculated from sales order lines
  const productRevenue = new Map<string, { name: string; revenue: number; units: number }>();
  for (const order of sales.rows) {
    for (const line of order.lines || []) {
      const product = products.rows.find((p) => p.id === line.product_id);
      if (product && line.product_id) {
        const existing = productRevenue.get(line.product_id) || {
          name: product.product_name,
          revenue: 0,
          units: 0,
        };
        existing.revenue += (line.line_total_incvat || 0);
        existing.units += (line.quantity as number) || 0;
        productRevenue.set(line.product_id, existing);
      }
    }
  }

  const topProducts = Array.from(productRevenue.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  // Recent orders (first 5 from the filtered set)
  const recentOrders = sales.rows.slice(0, 5).map((order) => ({
    id: order.order_no || "#ORD-0000",
    customer: order.customer_name || "Unknown",
    amount: order.computed_total_incvat || 0,
    status: order.status || "draft",
    date: new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
    }).format(new Date(order.order_date || Date.now())),
  }));

  return {
    totalRevenue,
    totalOrders,
    totalExpenses,
    netProfit,
    receivables,
    payables,
    topProducts,
    recentOrders,
    readiness: state.readiness,
    message: state.message,
  };
}
