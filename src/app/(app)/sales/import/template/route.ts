import { buildCsv } from "@/lib/csv";

/**
 * GET /sales/import/template — the Sales Record template, matching the
 * agreed column spec exactly.
 *
 * The two SO-1001 rows demonstrate the two conventions that matter:
 *
 *  - a multi-line order is repeated rows sharing one `sales_order`;
 *  - order-level values (coupon/platform/member/point discount, shipping,
 *    grand_total, promotion, customer) appear on the FIRST row only and
 *    are left blank on the rest, so summing never double-counts them.
 *
 * The example also reconciles on purpose:
 *   gross 214.00 + 321.00 = 535.00
 *   - product discount 14.00 - coupon 20.00 - platform 10.00
 *   + shipping 40.00  =  531.00  =  grand_total
 */

const HEADERS = [
  "date",
  "time",
  "day",
  "channel",
  "branch",
  "sales_order",
  "sku",
  "barcode",
  "model_name",
  "product_name",
  "category",
  "division",
  "piece",
  "rrp_price",
  "selling_price",
  "product_discount",
  "coupon_discount",
  "platform_discount",
  "member_discount",
  "point_discount",
  "shipping_charge",
  "grand_total",
  "point_redeem",
  "member_id",
  "customer_name",
  "customer_phone_number",
  "customer_shipping_address",
  "zip_code",
  "customer_billing_address",
  "customer_tax_id",
  "customer_branch_id",
  "promotion_id",
  "status",
];

export function GET(): Response {
  const csv = buildCsv(HEADERS, [
    [
      "01-Aug-2026", "14:05", "Sat", "Shopee", "Central Rama 9", "SO-1001",
      "SKU-001", "8850000000001", "Model A", "Example product A", "Category A", "Division 1",
      "2", "120.00", "107.00", "14.00",
      "20.00", "10.00", "0.00", "0.00", "40.00", "531.00", "0",
      "M-00123", "Somchai Jaidee", "0812345678", "99/1 Sukhumvit Rd, Bangkok", "10110",
      "99/1 Sukhumvit Rd, Bangkok", "0105558000000", "00000", "PROMO-AUG", "fulfilled",
    ],
    // Same order: order-level columns intentionally blank.
    [
      "01-Aug-2026", "14:05", "Sat", "Shopee", "Central Rama 9", "SO-1001",
      "SKU-002", "8850000000002", "Model B", "Example product B", "Category B", "Division 1",
      "1", "350.00", "321.00", "0.00",
      "", "", "", "", "", "", "",
      "", "", "", "", "", "", "", "", "", "",
    ],
    [
      "02-Aug-2026", "09:30", "Sun", "Storefront", "Central Rama 9", "SO-1002",
      "SKU-001", "8850000000001", "Model A", "Example product A", "Category A", "Division 1",
      "1", "120.00", "107.00", "0.00",
      "0.00", "0.00", "0.00", "0.00", "0.00", "107.00", "0",
      "", "Walk-in customer", "", "", "", "", "", "", "", "confirmed",
    ],
  ]);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ebos-sales-record-template.csv"',
    },
  });
}
