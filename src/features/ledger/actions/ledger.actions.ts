"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/database/services/supabase-server";
import { todayIso } from "@/domain/period";
import { requireGroup } from "@/lib/session";
import { deriveLedgerStatus } from "../types/ledger";
import type { GenerateState, PaymentState } from "./state";
import type {
  ExpenseRow,
  LedgerEntryRow,
  PurchaseOrderLineRow,
  PurchaseOrderRow,
  SalesOrderRow,
  SupplierRow,
} from "@/database/types/database.types";

/**
 * Records money received or paid.
 *
 * The amount is CUMULATIVE, not incremental — the box holds what has been
 * settled in total, because that is the figure somebody can check against
 * a statement. An incremental box makes a double-submitted form pay the
 * invoice twice, and there is no way to tell afterwards which of the two
 * entries was the mistake.
 *
 * The status is never chosen; it is derived from the amount and the due
 * date. A clerk who banks half an invoice and picks "Paid" has closed a
 * debt that is still owed, and it disappears from every ageing report that
 * would have caught it.
 */
export async function recordPaymentAction(
  _prev: PaymentState,
  form: FormData
): Promise<PaymentState> {
  await requireGroup("execution");

  const id = String(form.get("entry_id") ?? "").trim();
  if (!id) return fail("No ledger entry was selected.");

  const paid = toAmount(String(form.get("paid_amount") ?? ""));
  if (paid === null) {
    return fail(`"${form.get("paid_amount")}" is not an amount.`);
  }
  if (paid < 0) return fail("A payment cannot be negative. To reverse one, lower the total.");

  const supabase = await createClient();

  const { data: entry, error: readError } = await supabase
    .from("ledger_entries")
    .select("id, doc_no, kind, amount, paid_amount, due_date, status")
    .eq("id", id)
    .maybeSingle<Pick<LedgerEntryRow, "id" | "doc_no" | "kind" | "amount" | "paid_amount" | "due_date" | "status">>();

  if (readError) return fail(readError.message);
  if (!entry) return fail("That ledger entry no longer exists.");

  if (entry.status === "void") {
    return fail(`${entry.doc_no} is void. Un-void it before recording a payment against it.`);
  }

  /**
   * Overpayment is refused rather than silently capped.
   *
   * Paying more than the invoice is either a keying error or a genuine
   * overpayment that needs a credit note — and both need a person, not a
   * clamp that hides the difference.
   */
  if (paid > entry.amount + 0.005) {
    return fail(
      `${paid.toFixed(2)} is more than the ${entry.amount.toFixed(2)} owed on ${entry.doc_no}. Raise a credit note for the difference rather than overpaying the document.`
    );
  }

  const status = deriveLedgerStatus(
    { amount: entry.amount, paid_amount: paid, due_date: entry.due_date, status: entry.status },
    todayIso()
  );

  const { error } = await supabase
    .from("ledger_entries")
    .update({ paid_amount: paid, status })
    .eq("id", id);

  if (error) return fail(error.message);

  revalidateEverywhere();

  return {
    ok: true,
    error: null,
    docNo: entry.doc_no,
    status,
    outstanding: Math.round((entry.amount - paid) * 100) / 100,
  };
}

/**
 * Raises the receivables and payables that the documents imply.
 *
 * One AR per non-cancelled sales order, one AP per issued purchase order,
 * one AP per posted expense. Anything that already has an entry is left
 * alone, so this is safe to press twice — and pressing it is the whole
 * point: the ledger is not a second book somebody keys, it is the payment
 * side of documents that already exist.
 *
 * Terms come from the document or the supplier, not from a global default,
 * because that is what makes a due date defensible when a customer
 * disputes it.
 */
export async function generateLedgerAction(
  _prev: GenerateState,
  _form: FormData
): Promise<GenerateState> {
  await requireGroup("execution");

  const supabase = await createClient();

  const [{ data: entries }, { data: orders }, { data: pos }, { data: poLines }, { data: expenses }, { data: suppliers }] =
    await Promise.all([
      supabase.from("ledger_entries").select("sales_order_id, purchase_order_id, expense_id, doc_no"),
      supabase.from("sales_orders").select("id, order_no, order_date, channel, customer_name, grand_total_incvat, status"),
      supabase.from("purchase_orders").select("id, po_no, order_date, supplier_id, payment_terms_days, po_status, freight_cost_exvat, duty_cost_exvat, other_cost_exvat"),
      supabase.from("purchase_order_lines").select("purchase_order_id, quantity_ordered, unit_cost_exvat"),
      supabase.from("expenses").select("id, doc_no, expense_date, description, amount_exvat, vat_amount, status"),
      supabase.from("suppliers").select("id, name, payment_terms_days"),
    ]);

  const billedOrders = new Set((entries ?? []).map((e) => e.sales_order_id).filter(Boolean));
  const billedPos = new Set((entries ?? []).map((e) => e.purchase_order_id).filter(Boolean));
  const billedExpenses = new Set((entries ?? []).map((e) => e.expense_id).filter(Boolean));
  const usedDocNos = new Set((entries ?? []).map((e) => e.doc_no));

  const supplierById = new Map(
    ((suppliers ?? []) as Pick<SupplierRow, "id" | "name" | "payment_terms_days">[]).map((s) => [s.id, s])
  );

  const lineTotal = new Map<string, number>();
  for (const line of (poLines ?? []) as Pick<PurchaseOrderLineRow, "purchase_order_id" | "quantity_ordered" | "unit_cost_exvat">[]) {
    lineTotal.set(
      line.purchase_order_id,
      (lineTotal.get(line.purchase_order_id) ?? 0) + line.quantity_ordered * line.unit_cost_exvat
    );
  }

  const payload: Partial<LedgerEntryRow>[] = [];

  /** Keeps doc_no unique without a round trip per row. */
  const uniqueDocNo = (base: string): string => {
    let candidate = base;
    let suffix = 1;
    while (usedDocNos.has(candidate)) candidate = `${base}-${++suffix}`;
    usedDocNos.add(candidate);
    return candidate;
  };

  for (const order of ((orders ?? []) as SalesOrderRow[])) {
    if (order.status === "cancelled" || billedOrders.has(order.id)) continue;
    payload.push({
      kind: "ar",
      doc_no: uniqueDocNo(`AR-${order.order_no.replace(/^SO-/, "")}`),
      issue_date: order.order_date,
      due_date: addDays(order.order_date, termsForChannel(order.channel)),
      counterparty: order.customer_name,
      channel: order.channel,
      sales_order_id: order.id,
      amount: order.grand_total_incvat ?? 0,
      paid_amount: 0,
      status: "open",
    });
  }

  for (const po of ((pos ?? []) as PurchaseOrderRow[])) {
    if (po.po_status === "draft" || po.po_status === "cancelled" || billedPos.has(po.id)) continue;
    const supplier = supplierById.get(po.supplier_id);
    const terms = po.payment_terms_days ?? supplier?.payment_terms_days ?? 30;
    payload.push({
      kind: "ap",
      doc_no: uniqueDocNo(`AP-${po.po_no.replace(/^PO-/, "")}`),
      issue_date: po.order_date,
      due_date: addDays(po.order_date, terms),
      counterparty: supplier?.name ?? "",
      purchase_order_id: po.id,
      amount: round2(
        (lineTotal.get(po.id) ?? 0) + po.freight_cost_exvat + po.duty_cost_exvat + po.other_cost_exvat
      ),
      paid_amount: 0,
      status: "open",
    });
  }

  for (const expense of ((expenses ?? []) as ExpenseRow[])) {
    if (expense.status !== "posted" || billedExpenses.has(expense.id)) continue;
    payload.push({
      kind: "ap",
      doc_no: uniqueDocNo(`AP-${expense.doc_no}`),
      issue_date: expense.expense_date,
      due_date: addDays(expense.expense_date, 30),
      counterparty: expense.description,
      expense_id: expense.id,
      amount: round2(expense.amount_exvat + expense.vat_amount),
      paid_amount: 0,
      status: "open",
    });
  }

  if (payload.length === 0) {
    return {
      ok: true,
      error: null,
      receivables: 0,
      payables: 0,
    };
  }

  const { error } = await supabase.from("ledger_entries").insert(payload);
  if (error) return { ok: false, error: error.message, receivables: 0, payables: 0 };

  revalidateEverywhere();

  return {
    ok: true,
    error: null,
    receivables: payload.filter((row) => row.kind === "ar").length,
    payables: payload.filter((row) => row.kind === "ap").length,
  };
}

/**
 * Settlement terms by channel.
 *
 * A marketplace pays out on its own cycle and a shop counter is settled
 * before the customer leaves; treating both as net-30 would put money in
 * the overdue column that was never late and hide money that is.
 */
function termsForChannel(channel: string): number {
  if (channel === "Retail Store") return 0;
  if (channel === "Shopee" || channel === "Lazada" || channel === "TikTok Shop") return 15;
  return 7;
}

function addDays(isoDate: string, days: number): string {
  const base = Date.UTC(
    Number(isoDate.slice(0, 4)),
    Number(isoDate.slice(5, 7)) - 1,
    Number(isoDate.slice(8, 10))
  );
  return new Date(base + days * 86_400_000).toISOString().slice(0, 10);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function toAmount(raw: string): number | null {
  const cleaned = raw.trim().replace(/[฿,\s]/g, "");
  if (cleaned === "") return 0;
  const value = Number(cleaned);
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
}

function fail(error: string): PaymentState {
  return { ok: false, error, docNo: null, status: null, outstanding: 0 };
}

function revalidateEverywhere(): void {
  // Cash moving changes the AR/AP screen and the finance overview; it does
  // NOT change the P&L, which is accrual — an invoice is revenue when it
  // is raised, not when it is paid.
  revalidatePath("/execution/ar-ap");
  revalidatePath("/finance");
  revalidatePath("/dashboard");
}
