"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/database/services/supabase-server";
import { todayIso } from "@/domain/period";
import { getSession, requireGroup } from "@/lib/session";
import {
  deriveReceiveStatus,
  nextDocumentNo,
  PO_STATUSES,
  RETURN_REASONS,
  RETURN_STATUSES,
} from "../types/receiving";
import type { PurchaseActionState, ReceiveState } from "./state";
import type {
  PoStatus,
  PurchaseOrderLineRow,
  PurchaseOrderRow,
  PurchaseReturnReason,
  PurchaseReturnRow,
  PurchaseReturnStatus,
} from "@/database/types/database.types";

function text(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

function toNumber(raw: string): number {
  const value = Number(raw.replace(/,/g, ""));
  return raw === "" || Number.isNaN(value) ? 0 : value;
}

function fail(error: string): PurchaseActionState {
  return { ok: false, error, created: null };
}

type Client = Awaited<ReturnType<typeof createClient>>;

/** Reads the highest existing document number so the next one follows it. */
async function nextNumber(supabase: Client, table: "purchase_orders" | "purchase_returns") {
  const column = table === "purchase_orders" ? "po_no" : "return_no";
  const { data } = await supabase
    .from(table)
    .select(column)
    .order(column, { ascending: false })
    .limit(1);
  const latest = (data as Record<string, string>[] | null)?.[0]?.[column];
  const year = new Date().toISOString().slice(0, 4);
  return nextDocumentNo(table === "purchase_orders" ? "PO" : "RET", latest, year);
}

interface DraftLine {
  productId: string;
  quantity: number;
  cost: number;
}

/** Reads the repeated line fields the PO form posts. */
function draftLines(form: FormData): DraftLine[] {
  // getAll preserves DOM order, so the three arrays line up index for
  // index without the row number encoded into every field name.
  const productIds = form.getAll("line_product").map((v) => String(v).trim());
  const quantities = form.getAll("line_qty").map((v) => toNumber(String(v)));
  const costs = form.getAll("line_cost").map((v) => toNumber(String(v)));

  const lines: DraftLine[] = [];
  for (let i = 0; i < productIds.length; i++) {
    // A blank row is an untouched row, not an error.
    if (!productIds[i]) continue;
    lines.push({ productId: productIds[i], quantity: quantities[i] ?? 0, cost: costs[i] ?? 0 });
  }
  return lines;
}

function validateLines(lines: DraftLine[]): string | null {
  if (lines.length === 0) return "Add at least one line.";
  for (const [index, line] of lines.entries()) {
    if (line.quantity <= 0) return `Line ${index + 1}: quantity must be greater than zero.`;
    if (line.cost < 0) return `Line ${index + 1}: unit cost cannot be negative.`;
  }
  const seen = new Set<string>();
  for (const line of lines) {
    // Two lines for the same product on one order make the receiving
    // screen ask the same question twice and give the stock ledger two
    // answers to reconcile.
    if (seen.has(line.productId)) return "The same product appears on more than one line.";
    seen.add(line.productId);
  }
  return null;
}

/** Raises a purchase order. */
export async function createPurchaseOrderAction(
  _prev: PurchaseActionState,
  form: FormData
): Promise<PurchaseActionState> {
  await requireGroup("execution");

  const supplierId = text(form, "supplier_id");
  const orderDate = text(form, "order_date");
  if (!supplierId) return fail("Choose a supplier.");
  if (!orderDate) return fail("An order date is required.");

  const lines = draftLines(form);
  const lineError = validateLines(lines);
  if (lineError) return fail(lineError);

  const supabase = await createClient();

  const { data: supplier, error: supplierError } = await supabase
    .from("suppliers")
    .select("id, payment_terms_days, currency")
    .eq("id", supplierId)
    .maybeSingle();

  if (supplierError) return fail(supplierError.message);
  if (!supplier) return fail("That supplier no longer exists.");

  const poNo = await nextNumber(supabase, "purchase_orders");

  const header: Partial<PurchaseOrderRow> = {
    po_no: poNo,
    supplier_id: supplierId,
    order_date: orderDate,
    expected_date: text(form, "expected_date") || null,
    po_status: asPoStatus(text(form, "po_status")),
    receive_status: "not_received",
    // Snapshotted from the supplier master at issue time: the screen shows
    // the terms read-only, this records what was actually agreed on the
    // day, which is what an aged-payables run has to use.
    payment_terms_days: (supplier as { payment_terms_days: number }).payment_terms_days,
    currency: (supplier as { currency: string }).currency,
    freight_cost_exvat: toNumber(text(form, "freight_cost_exvat")),
    duty_cost_exvat: toNumber(text(form, "duty_cost_exvat")),
    other_cost_exvat: toNumber(text(form, "other_cost_exvat")),
    note: text(form, "note") || null,
  };

  const { data: po, error: poError } = await supabase
    .from("purchase_orders")
    .insert(header)
    .select("id, po_no")
    .single<Pick<PurchaseOrderRow, "id" | "po_no">>();

  if (poError || !po) {
    return fail(
      poError?.code === "23505" ? `${poNo} already exists — try again.` : (poError?.message ?? "Could not save the order.")
    );
  }

  const { error: lineError2 } = await supabase.from("purchase_order_lines").insert(
    lines.map((line, index) => ({
      purchase_order_id: po.id,
      line_no: index + 1,
      product_id: line.productId,
      quantity_ordered: line.quantity,
      quantity_received: 0,
      unit_cost_exvat: line.cost,
    }))
  );

  if (lineError2) {
    // Compensating delete: PostgREST gives no transaction, and a PO with
    // no lines is a document that orders nothing while still appearing in
    // every open-order report.
    await supabase.from("purchase_orders").delete().eq("id", po.id);
    return fail(`Lines: ${lineError2.message}. Nothing was saved.`);
  }

  revalidateEverywhere();
  return { ok: true, error: null, created: po.po_no };
}

/**
 * Edits a purchase order.
 *
 * Header fields are always editable. LINES ARE NOT, once anything has
 * been received against them: rewriting what was ordered after goods
 * arrived erases the discrepancy the receiving desk is trying to settle,
 * and a short delivery silently becomes a complete one. The rule is
 * enforced here and not only in the UI, because a rule enforced only in
 * the browser is not enforced.
 */
export async function updatePurchaseOrderAction(
  _prev: PurchaseActionState,
  form: FormData
): Promise<PurchaseActionState> {
  await requireGroup("execution");

  const id = text(form, "purchase_order_id");
  if (!id) return fail("No purchase order to update.");

  const supabase = await createClient();

  const { data: existing, error: readError } = await supabase
    .from("purchase_orders")
    .select("id, po_no, po_status")
    .eq("id", id)
    .maybeSingle();

  if (readError) return fail(readError.message);
  if (!existing) return fail("That purchase order no longer exists.");

  const poNo = (existing as { po_no: string }).po_no;

  const { data: currentLines, error: linesError } = await supabase
    .from("purchase_order_lines")
    .select("id, quantity_received")
    .eq("purchase_order_id", id);

  if (linesError) return fail(linesError.message);

  const anythingReceived = (currentLines ?? []).some(
    (l) => (l as { quantity_received: number }).quantity_received > 0
  );

  const header: Partial<PurchaseOrderRow> = {
    expected_date: text(form, "expected_date") || null,
    po_status: asPoStatus(text(form, "po_status")),
    freight_cost_exvat: toNumber(text(form, "freight_cost_exvat")),
    duty_cost_exvat: toNumber(text(form, "duty_cost_exvat")),
    other_cost_exvat: toNumber(text(form, "other_cost_exvat")),
    note: text(form, "note") || null,
    updated_at: new Date().toISOString(),
  };

  const { error: updateError } = await supabase.from("purchase_orders").update(header).eq("id", id);
  if (updateError) return fail(updateError.message);

  const lines = draftLines(form);
  if (lines.length > 0) {
    if (anythingReceived) {
      return fail(
        `${poNo} already has goods received against it, so its lines are fixed. Record a return if something has to come off the order.`
      );
    }

    const lineError = validateLines(lines);
    if (lineError) return fail(lineError);

    // Replace wholesale rather than diff. Nothing has been received, so
    // no line carries history worth preserving, and a diff would need to
    // match rows across a form that has no stable line identity.
    const { error: deleteError } = await supabase
      .from("purchase_order_lines")
      .delete()
      .eq("purchase_order_id", id);
    if (deleteError) return fail(deleteError.message);

    const { error: insertError } = await supabase.from("purchase_order_lines").insert(
      lines.map((line, index) => ({
        purchase_order_id: id,
        line_no: index + 1,
        product_id: line.productId,
        quantity_ordered: line.quantity,
        quantity_received: 0,
        unit_cost_exvat: line.cost,
      }))
    );
    if (insertError) return fail(`Lines: ${insertError.message}`);
  }

  revalidateEverywhere();
  return { ok: true, error: null, created: poNo };
}

/**
 * Records a delivery.
 *
 * The status is DERIVED from the quantities, never typed. A clerk who
 * counts 8 of 10 and picks "complete" from a dropdown has made the
 * document disagree with the warehouse, and every report downstream
 * believes the dropdown. The one thing that genuinely cannot be derived
 * is whether a short delivery is still expected (partial) or has been
 * accepted as final (short) — that is a decision, and it arrives as the
 * `close_short` checkbox.
 *
 * Stock is reconciled rather than appended: the purchase movements for
 * this PO are deleted and rewritten from the quantities just entered. A
 * correction to yesterday's count must not leave yesterday's number in
 * the ledger as well, which is what appending would do.
 */
export async function receivePurchaseOrderAction(
  _prev: ReceiveState,
  form: FormData
): Promise<ReceiveState> {
  await requireGroup("execution");

  const bad = (error: string): ReceiveState => ({
    ok: false,
    error,
    poNo: null,
    receiveStatus: null,
    linesReceived: 0,
  });

  const id = text(form, "purchase_order_id");
  const receivedDate = text(form, "received_date");
  if (!id) return bad("No purchase order to receive.");
  if (!receivedDate) return bad("A received date is required — the stock ledger is dated by it.");

  /**
   * Goods cannot be received tomorrow.
   *
   * The date on this form becomes inventory_movements.moved_at, so a
   * future one puts stock in the ledger that is not in the building. Every
   * downstream screen then has to decide what to do about it, and they
   * decide differently: an on-hand figure that sums the whole ledger counts
   * it, a weekly projection that only looks at the current week does not,
   * and the two disagree about the same product on the same day.
   *
   * Refused here, at the one place the bad date can enter, rather than
   * worked around in five readers. To book an expected delivery, leave it
   * outstanding on the PO — that is what the expected date is for.
   */
  const today = todayIso();
  if (receivedDate > today) {
    return bad(
      `${receivedDate} is in the future. Goods are received on the day they arrive; to record one that is still coming, leave it outstanding and set the expected date instead.`
    );
  }

  const lineIds = form.getAll("receive_line_id").map((v) => String(v));
  const quantities = form.getAll("receive_qty").map((v) => toNumber(String(v)));
  const closeShort = text(form, "close_short") === "on";

  const supabase = await createClient();

  const { data: po, error: poError } = await supabase
    .from("purchase_orders")
    .select("id, po_no, po_status")
    .eq("id", id)
    .maybeSingle();

  if (poError) return bad(poError.message);
  if (!po) return bad("That purchase order no longer exists.");

  const poNo = (po as { po_no: string }).po_no;

  const { data: lines, error: linesError } = await supabase
    .from("purchase_order_lines")
    .select("id, product_id, quantity_ordered, unit_cost_exvat")
    .eq("purchase_order_id", id);

  if (linesError) return bad(linesError.message);

  const byId = new Map(
    (lines ?? []).map((l) => [
      (l as Pick<PurchaseOrderLineRow, "id">).id,
      l as Pick<PurchaseOrderLineRow, "id" | "product_id" | "quantity_ordered" | "unit_cost_exvat">,
    ])
  );

  const received: { lineId: string; productId: string; ordered: number; qty: number; cost: number }[] = [];

  for (let i = 0; i < lineIds.length; i++) {
    const line = byId.get(lineIds[i]);
    if (!line) return bad("A line on the form is not on this purchase order any more. Reload and try again.");
    const qty = quantities[i] ?? 0;
    if (qty < 0) return bad(`Received quantity cannot be negative (line ${i + 1}).`);
    received.push({
      lineId: line.id,
      productId: line.product_id,
      ordered: line.quantity_ordered,
      qty,
      cost: line.unit_cost_exvat,
    });
  }

  if (received.length === 0) return bad("Nothing to receive.");

  const status = deriveReceiveStatus(
    received.map((r) => ({ ordered: r.ordered, received: r.qty })),
    closeShort
  );

  for (const row of received) {
    const { error } = await supabase
      .from("purchase_order_lines")
      .update({ quantity_received: row.qty })
      .eq("id", row.lineId);
    if (error) return bad(`Line update: ${error.message}`);
  }

  const anythingReceived = received.some((r) => r.qty > 0);

  const { error: headerError } = await supabase
    .from("purchase_orders")
    .update({
      receive_status: status,
      received_date: anythingReceived ? receivedDate : null,
      // A delivery closes the document unless the balance is still coming.
      po_status:
        status === "complete" || status === "over" || status === "short"
          ? "closed"
          : (po as { po_status: PoStatus }).po_status === "draft" && anythingReceived
            ? "ordered"
            : (po as { po_status: PoStatus }).po_status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (headerError) return bad(headerError.message);

  const { error: clearError } = await supabase
    .from("inventory_movements")
    .delete()
    .eq("reference", poNo)
    .eq("movement_type", "purchase");

  if (clearError) return bad(`Stock ledger: ${clearError.message}`);

  const movements = received
    .filter((r) => r.qty > 0)
    .map((r) => ({
      product_id: r.productId,
      moved_at: receivedDate,
      movement_type: "purchase" as const,
      quantity_delta: r.qty,
      unit_cost_exvat: r.cost,
      reference: poNo,
      note: null,
    }));

  if (movements.length > 0) {
    const { error } = await supabase.from("inventory_movements").insert(movements);
    if (error) return bad(`Stock ledger: ${error.message}. The receipt was saved but stock did not move.`);
  }

  revalidateEverywhere();
  return {
    ok: true,
    error: null,
    poNo,
    receiveStatus: status,
    linesReceived: movements.length,
  };
}

/**
 * Sends goods back.
 *
 * Writes a NEGATIVE stock movement rather than reducing the line's
 * quantity_received. What arrived, arrived — that is what the delivery
 * note said and what the supplier will invoice. Editing the receipt
 * instead would leave no trace that anything was wrong, which is exactly
 * what a claim has to prove.
 */
export async function createPurchaseReturnAction(
  _prev: PurchaseActionState,
  form: FormData
): Promise<PurchaseActionState> {
  await requireGroup("execution");

  const lineId = text(form, "purchase_order_line_id");
  const quantity = toNumber(text(form, "quantity"));
  const reason = text(form, "reason");
  const returnDate = text(form, "return_date");

  if (!lineId) return fail("Choose the line the goods came in on.");
  if (quantity <= 0) return fail("Return quantity must be greater than zero.");
  if (!RETURN_REASONS.some((r) => r.value === reason)) return fail("Choose a reason for the return.");
  if (!returnDate) return fail("A return date is required — the stock ledger is dated by it.");

  const supabase = await createClient();

  const { data: line, error: lineError } = await supabase
    .from("purchase_order_lines")
    .select("id, purchase_order_id, product_id, quantity_received, unit_cost_exvat")
    .eq("id", lineId)
    .maybeSingle();

  if (lineError) return fail(lineError.message);
  if (!line) return fail("That line no longer exists.");

  const row = line as Pick<
    PurchaseOrderLineRow,
    "id" | "purchase_order_id" | "product_id" | "quantity_received" | "unit_cost_exvat"
  >;

  const { data: already } = await supabase
    .from("purchase_returns")
    .select("quantity, status")
    .eq("purchase_order_line_id", lineId);

  const returnedSoFar = (already ?? [])
    .filter((r) => (r as { status: string }).status !== "rejected")
    .reduce((sum, r) => sum + (r as { quantity: number }).quantity, 0);

  // You cannot send back more than turned up. Without this the stock
  // ledger goes negative on a product that was never short.
  if (quantity + returnedSoFar > row.quantity_received) {
    return fail(
      `Only ${row.quantity_received - returnedSoFar} of the ${row.quantity_received} received are still here to return.`
    );
  }

  const returnNo = await nextNumber(supabase, "purchase_returns");

  const payload: Partial<PurchaseReturnRow> = {
    return_no: returnNo,
    purchase_order_id: row.purchase_order_id,
    purchase_order_line_id: row.id,
    product_id: row.product_id,
    quantity,
    unit_cost_exvat: row.unit_cost_exvat,
    reason: reason as PurchaseReturnReason,
    note: text(form, "note") || null,
    return_date: returnDate,
    status: "raised",
  };

  const { data: created, error: insertError } = await supabase
    .from("purchase_returns")
    .insert(payload)
    .select("id, return_no")
    .single<Pick<PurchaseReturnRow, "id" | "return_no">>();

  if (insertError || !created) {
    return fail(insertError?.message ?? "Could not record the return.");
  }

  const { error: stockError } = await supabase.from("inventory_movements").insert({
    product_id: row.product_id,
    moved_at: returnDate,
    movement_type: "return",
    // Negative: a supplier return takes stock out. A customer return uses
    // the same type with a positive delta — the sign carries the
    // direction, as it does everywhere else in this ledger.
    quantity_delta: -quantity,
    unit_cost_exvat: row.unit_cost_exvat,
    reference: created.return_no,
    note: `Returned to supplier: ${reason}`,
  });

  if (stockError) {
    await supabase.from("purchase_returns").delete().eq("id", created.id);
    return fail(`Stock ledger: ${stockError.message}. Nothing was recorded.`);
  }

  revalidateEverywhere();
  return { ok: true, error: null, created: created.return_no };
}

/**
 * Moves a return along: raised, sent, credited, rejected.
 *
 * REJECTED is the one that touches stock. It means the supplier refused
 * the claim and the goods stayed here, so the negative movement has to
 * come back out; moving off rejected puts it back. Every other transition
 * is paperwork.
 */
export async function updateReturnStatusAction(
  _prev: PurchaseActionState,
  form: FormData
): Promise<PurchaseActionState> {
  await requireGroup("execution");

  const id = text(form, "return_id");
  const status = text(form, "status");
  if (!id) return fail("No return to update.");
  if (!RETURN_STATUSES.some((s) => s.value === status)) return fail("Unknown return status.");

  const supabase = await createClient();

  const { data: existing, error: readError } = await supabase
    .from("purchase_returns")
    .select("id, return_no, product_id, quantity, unit_cost_exvat, return_date, reason, status")
    .eq("id", id)
    .maybeSingle();

  if (readError) return fail(readError.message);
  if (!existing) return fail("That return no longer exists.");

  const row = existing as PurchaseReturnRow;
  const wasRejected = row.status === "rejected";
  const nowRejected = status === "rejected";

  const { error: updateError } = await supabase
    .from("purchase_returns")
    .update({ status: status as PurchaseReturnStatus, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (updateError) return fail(updateError.message);

  if (!wasRejected && nowRejected) {
    const { error } = await supabase
      .from("inventory_movements")
      .delete()
      .eq("reference", row.return_no)
      .eq("movement_type", "return");
    if (error) return fail(`Stock ledger: ${error.message}`);
  } else if (wasRejected && !nowRejected) {
    const { error } = await supabase.from("inventory_movements").insert({
      product_id: row.product_id,
      moved_at: row.return_date,
      movement_type: "return",
      quantity_delta: -row.quantity,
      unit_cost_exvat: row.unit_cost_exvat,
      reference: row.return_no,
      note: `Returned to supplier: ${row.reason}`,
    });
    if (error) return fail(`Stock ledger: ${error.message}`);
  }

  revalidateEverywhere();
  return { ok: true, error: null, created: row.return_no };
}

/** Adds a comment to the trail. Append only — nothing here overwrites. */
export async function addPurchaseCommentAction(
  _prev: PurchaseActionState,
  form: FormData
): Promise<PurchaseActionState> {
  await requireGroup("execution");

  const id = text(form, "purchase_order_id");
  const body = text(form, "body");
  if (!id) return fail("No purchase order to comment on.");
  if (!body) return fail("Write something first.");

  const session = await getSession();
  const supabase = await createClient();

  const { error } = await supabase.from("purchase_order_comments").insert({
    purchase_order_id: id,
    body,
    author_email: session.email,
  });

  if (error) return fail(error.message);

  revalidatePath("/execution/purchase-order");
  return { ok: true, error: null, created: null };
}

function asPoStatus(raw: string): PoStatus {
  return PO_STATUSES.find((s) => s === raw) ?? "draft";
}

/**
 * Purchasing moves stock, so it moves more than the purchasing screen.
 * PSI reads purchase orders for its P column and the ledger for its I;
 * the dashboard reads both.
 */
function revalidateEverywhere() {
  revalidatePath("/execution/purchase-order");
  revalidatePath("/reports/psi");
  revalidatePath("/dashboard");
  revalidatePath("/inventory");
}
