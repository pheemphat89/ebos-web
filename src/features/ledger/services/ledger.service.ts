import "server-only";
import { fetchAll, worst, type DataReadiness } from "@/database/services/query";
import { AGEING_BUCKETS, closedThrough, daysBetween, todayIso, type AgeingBucket } from "@/domain/period";
import { bucketOf, deriveLedgerStatus, isOutstanding } from "../types/ledger";
import type {
  ExpenseRow,
  LedgerEntryRow,
  LedgerKind,
  LedgerStatus,
  PurchaseOrderLineRow,
  PurchaseOrderRow,
  SalesOrderRow,
  SupplierRow,
} from "@/database/types/database.types";

/**
 * The receivables and payables book.
 *
 * AR/AP IS NOT A SEPARATE LEDGER SOMEBODY KEYS. Every row here belongs to
 * a document that already exists: a sales order, a purchase order or an
 * expense. What the ledger adds is the one thing those documents do not
 * record — whether the money has moved — so the entry stores the payment
 * and points back at the source for the amount.
 *
 * That is why this service also reports UNBILLED documents. A sales order
 * with no receivable against it is not a clean book, it is an invoice
 * nobody raised, and a screen that only lists what exists cannot show you
 * what is missing.
 *
 * AR is INC-VAT — it is what the customer actually owes, VAT included,
 * and a collections call is about the invoice total. AP from purchase
 * orders is ex-VAT plus landed cost, matching what the supplier invoiced
 * in the purchasing module. The P&L is where the two are put on one basis;
 * a cash-collection screen must show the figure on the document.
 */

export interface LedgerEntryView extends LedgerEntryRow {
  /** What the amounts say, which is not always what the row stores. */
  derivedStatus: LedgerStatus;
  bucket: AgeingBucket;
  /** Positive once past due; zero or negative before. */
  daysOverdue: number;
  daysToDue: number;
  /** The document this came from, for the link back. */
  sourceLabel: string;
  sourceHref: string | null;
  /**
   * The source document's current total, when it can be read. A gap means
   * the document changed after the entry was raised.
   */
  documentAmount: number | null;
}

export interface AgeingRow {
  bucket: AgeingBucket;
  count: number;
  amount: number;
}

export interface UnbilledDoc {
  kind: LedgerKind;
  reference: string;
  date: string;
  counterparty: string;
  amount: number;
}

export interface LedgerFilter {
  kind?: string;
  status?: string;
  from?: string;
  to?: string;
  bucket?: string;
  search?: string;
}

export interface LedgerBook {
  rows: LedgerEntryView[];
  ageing: Record<LedgerKind, AgeingRow[]>;
  totals: Record<LedgerKind, { outstanding: number; overdue: number; count: number; overdueCount: number }>;
  /** Documents with no ledger entry at all. */
  unbilled: UnbilledDoc[];
  counterparties: string[];
  today: string;
  closedThrough: string;
  readiness: DataReadiness;
  message: string | null;
}

export async function getLedgerBook(filter: LedgerFilter = {}): Promise<LedgerBook> {
  const [entries, orders, pos, poLines, expenses, suppliers] = await Promise.all([
    fetchAll<LedgerEntryRow>("ledger_entries"),
    fetchAll<SalesOrderRow>("sales_orders"),
    fetchAll<PurchaseOrderRow>("purchase_orders"),
    fetchAll<PurchaseOrderLineRow>("purchase_order_lines"),
    fetchAll<ExpenseRow>("expenses"),
    fetchAll<SupplierRow>("suppliers"),
  ]);

  const state = worst(entries, orders, pos, poLines, expenses, suppliers);
  const today = todayIso();

  const orderById = new Map(orders.rows.map((o) => [o.id, o]));
  const poById = new Map(pos.rows.map((p) => [p.id, p]));
  const expenseById = new Map(expenses.rows.map((e) => [e.id, e]));
  const supplierById = new Map(suppliers.rows.map((s) => [s.id, s]));

  const poTotal = new Map<string, number>();
  for (const line of poLines.rows) {
    poTotal.set(
      line.purchase_order_id,
      (poTotal.get(line.purchase_order_id) ?? 0) + line.quantity_ordered * line.unit_cost_exvat
    );
  }
  const purchaseTotal = (po: PurchaseOrderRow): number =>
    round2(
      (poTotal.get(po.id) ?? 0) + po.freight_cost_exvat + po.duty_cost_exvat + po.other_cost_exvat
    );

  const all: LedgerEntryView[] = entries.rows.map((entry) => {
    const derivedStatus = deriveLedgerStatus(entry, today);
    const overdue = daysBetween(entry.due_date, today);

    const order = entry.sales_order_id ? orderById.get(entry.sales_order_id) : undefined;
    const po = entry.purchase_order_id ? poById.get(entry.purchase_order_id) : undefined;
    const expense = entry.expense_id ? expenseById.get(entry.expense_id) : undefined;

    return {
      ...entry,
      derivedStatus,
      bucket: bucketOf(entry.due_date, derivedStatus, today),
      daysOverdue: Math.max(0, overdue),
      daysToDue: -overdue,
      sourceLabel: order
        ? order.order_no
        : po
          ? po.po_no
          : expense
            ? expense.doc_no
            : "",
      sourceHref: order
        ? `/execution/sales?search=${encodeURIComponent(order.order_no)}`
        : po
          ? `/execution/purchase-order?search=${encodeURIComponent(po.po_no)}`
          : null,
      documentAmount: order
        ? (order.grand_total_incvat ?? null)
        : po
          ? purchaseTotal(po)
          : expense
            ? round2(expense.amount_exvat + expense.vat_amount)
            : null,
    };
  });

  /**
   * The ageing and the totals are computed on EVERYTHING, before the
   * filters below. A summary that moved when somebody narrowed the list
   * would answer "how much is overdue in the rows I am looking at",
   * which is never the question being asked of an ageing report.
   */
  const ageing = {
    ar: ageingFor(all, "ar"),
    ap: ageingFor(all, "ap"),
  };

  const totals = {
    ar: totalsFor(all, "ar"),
    ap: totalsFor(all, "ap"),
  };

  const search = filter.search?.trim().toLowerCase() ?? "";
  const rows = all
    .filter((entry) => {
      if (filter.kind && filter.kind !== "all" && entry.kind !== filter.kind) return false;
      if (filter.status && filter.status !== "all" && entry.derivedStatus !== filter.status) return false;
      if (filter.bucket && filter.bucket !== "all" && entry.bucket !== filter.bucket) return false;
      // Filtered on the DUE date, not the issue date: this screen exists to
      // answer "what has to be settled this week", and that is a question
      // about when money is due, not when a document was raised.
      if (filter.from && entry.due_date < filter.from) return false;
      if (filter.to && entry.due_date > filter.to) return false;
      if (search) {
        const haystack = [entry.doc_no, entry.counterparty, entry.sourceLabel, entry.channel, entry.note]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    })
    // Most urgent first: the oldest overdue is the one somebody has to act
    // on today, and it is the row a collections call starts from.
    .sort(
      (a, b) =>
        Number(isOutstanding(b.derivedStatus)) - Number(isOutstanding(a.derivedStatus)) ||
        a.due_date.localeCompare(b.due_date) ||
        a.doc_no.localeCompare(b.doc_no)
    );

  return {
    rows,
    ageing,
    totals,
    unbilled: findUnbilled(entries.rows, orders.rows, pos.rows, expenses.rows, supplierById, purchaseTotal),
    counterparties: [...new Set(all.map((e) => e.counterparty))].sort(),
    today,
    closedThrough: closedThrough(today),
    readiness: state.readiness,
    message: state.message,
  };
}

function ageingFor(rows: readonly LedgerEntryView[], kind: LedgerKind): AgeingRow[] {
  return AGEING_BUCKETS.map((bucket) => {
    const matching = rows.filter(
      (row) => row.kind === kind && isOutstanding(row.derivedStatus) && row.bucket === bucket
    );
    return {
      bucket,
      count: matching.length,
      amount: round2(matching.reduce((sum, row) => sum + (row.amount - row.paid_amount), 0)),
    };
  });
}

function totalsFor(rows: readonly LedgerEntryView[], kind: LedgerKind) {
  const open = rows.filter((row) => row.kind === kind && isOutstanding(row.derivedStatus));
  const overdue = open.filter((row) => row.derivedStatus === "overdue");
  return {
    outstanding: round2(open.reduce((sum, row) => sum + (row.amount - row.paid_amount), 0)),
    overdue: round2(overdue.reduce((sum, row) => sum + (row.amount - row.paid_amount), 0)),
    count: open.length,
    overdueCount: overdue.length,
  };
}

/**
 * Documents with no ledger entry.
 *
 * Cancelled sales orders and draft POs are excluded — neither is a debt.
 * Everything else that has been committed to should have a receivable or a
 * payable against it, and if it does not, somebody's cash position is
 * wrong by exactly that much.
 */
function findUnbilled(
  entries: readonly LedgerEntryRow[],
  orders: readonly SalesOrderRow[],
  pos: readonly PurchaseOrderRow[],
  expenses: readonly ExpenseRow[],
  supplierById: Map<string, SupplierRow>,
  purchaseTotal: (po: PurchaseOrderRow) => number
): UnbilledDoc[] {
  const billedOrders = new Set(entries.map((e) => e.sales_order_id).filter(Boolean));
  const billedPos = new Set(entries.map((e) => e.purchase_order_id).filter(Boolean));
  const billedExpenses = new Set(entries.map((e) => e.expense_id).filter(Boolean));

  const out: UnbilledDoc[] = [];

  for (const order of orders) {
    if (order.status === "cancelled" || billedOrders.has(order.id)) continue;
    out.push({
      kind: "ar",
      reference: order.order_no,
      date: order.order_date,
      counterparty: order.customer_name,
      amount: order.grand_total_incvat ?? 0,
    });
  }

  for (const po of pos) {
    if (po.po_status === "draft" || po.po_status === "cancelled" || billedPos.has(po.id)) continue;
    out.push({
      kind: "ap",
      reference: po.po_no,
      date: po.order_date,
      counterparty: supplierById.get(po.supplier_id)?.name ?? "",
      amount: purchaseTotal(po),
    });
  }

  for (const expense of expenses) {
    if (expense.status !== "posted" || billedExpenses.has(expense.id)) continue;
    out.push({
      kind: "ap",
      reference: expense.doc_no,
      date: expense.expense_date,
      counterparty: expense.description,
      amount: round2(expense.amount_exvat + expense.vat_amount),
    });
  }

  return out.sort((a, b) => b.date.localeCompare(a.date) || a.reference.localeCompare(b.reference));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
