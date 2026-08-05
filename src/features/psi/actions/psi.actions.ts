"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/database/services/supabase-server";
import { requireGroup } from "@/lib/session";
import { nextDocumentNo } from "@/features/purchasing/types/receiving";
import { mondayOf, todayIso } from "../types/psi-week";
import type { PoDraftLine, PoDraftState, PsiKpiState, PsiPlanSaveState } from "./state";
import type {
  PsiPlanWeekRow,
  PurchaseOrderLineRow,
  PurchaseOrderRow,
  SupplierRow,
} from "@/database/types/database.types";

function text(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

function toNumber(raw: string): number {
  const value = Number(raw.replace(/,/g, ""));
  return raw === "" || Number.isNaN(value) ? 0 : value;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Saves the weekly plan.
 *
 * Only future weeks are writable. The grid already renders past columns
 * read-only, but that is presentation: history is derived from
 * transactions, so a plan row against a finished week would be a number
 * the report computes but never shows, sitting in the database waiting to
 * confuse whoever finds it.
 *
 * A cell keyed back to zero is DELETED rather than stored as zero. An
 * all-zero row is indistinguishable from an untouched week — both mean
 * "use the trailing average" to the report — so storing it would leave
 * rows behind that say nothing, one for every cell anybody ever typed in
 * and thought better of.
 */
export async function savePsiPlanAction(
  _prev: PsiPlanSaveState,
  form: FormData
): Promise<PsiPlanSaveState> {
  await requireGroup("reports");

  const keys = form.getAll("cell_key").map((v) => String(v));
  const purchases = form.getAll("cell_purchase").map((v) => toNumber(String(v)));
  const sales = form.getAll("cell_sale").map((v) => toNumber(String(v)));

  if (keys.length === 0) {
    return { ok: false, error: "Nothing to save.", saved: 0, cleared: 0, draft: [] };
  }

  const currentMonday = mondayOf(todayIso());
  const supabase = await createClient();

  const { data: existingRows, error: existingError } = await supabase
    .from("psi_plan_weeks")
    .select("id, product_id, week_start, planned_purchase, planned_sale, purchase_order_id");

  if (existingError) {
    return { ok: false, error: existingError.message, saved: 0, cleared: 0, draft: [] };
  }

  const existing = new Map(
    (existingRows ?? []).map((row) => [`${row.product_id}|${row.week_start}`, row])
  );

  const upserts: Partial<PsiPlanWeekRow>[] = [];
  const deletions: string[] = [];

  for (let i = 0; i < keys.length; i++) {
    const [productId, weekStart] = keys[i].split("|");
    if (!productId || !weekStart) {
      return { ok: false, error: `Malformed cell reference "${keys[i]}".`, saved: 0, cleared: 0, draft: [] };
    }
    if (mondayOf(weekStart) !== weekStart) {
      return {
        ok: false,
        error: `${weekStart} is not a Monday, so it does not name a week.`,
        saved: 0,
        cleared: 0,
        draft: [],
      };
    }
    if (weekStart < currentMonday) {
      return {
        ok: false,
        error: `Week ${weekStart} has already happened — its figures come from transactions and cannot be planned.`,
        saved: 0,
        cleared: 0,
        draft: [],
      };
    }

    const purchase = Math.max(0, round2(purchases[i] ?? 0));
    const sale = Math.max(0, round2(sales[i] ?? 0));
    const current = existing.get(keys[i]);

    // A row already turned into a PO is kept even at zero: it carries the
    // link the Purchase module reads back, and deleting it would sever a
    // PO from the plan that produced it.
    if (purchase === 0 && sale === 0 && !current?.purchase_order_id) {
      if (current) deletions.push(current.id);
      continue;
    }

    upserts.push({
      product_id: productId,
      week_start: weekStart,
      planned_purchase: purchase,
      planned_sale: sale,
      updated_at: new Date().toISOString(),
    });
  }

  if (upserts.length > 0) {
    const { error } = await supabase
      .from("psi_plan_weeks")
      .upsert(upserts, { onConflict: "product_id,week_start" });
    if (error) {
      return { ok: false, error: error.message, saved: 0, cleared: 0, draft: [] };
    }
  }

  if (deletions.length > 0) {
    const { error } = await supabase.from("psi_plan_weeks").delete().in("id", deletions);
    if (error) {
      return { ok: false, error: error.message, saved: upserts.length, cleared: 0, draft: [] };
    }
  }

  const draft = await buildDraft(supabase, upserts, existing);

  revalidatePath("/reports/psi");
  return { ok: true, error: null, saved: upserts.length, cleared: deletions.length, draft };
}

type Client = Awaited<ReturnType<typeof createClient>>;

/**
 * The PO Draft: every planned purchase in this save that is not already a
 * purchase order.
 *
 * Costs come from the product master rather than the form. A draft that
 * accepted a price from the browser would let the page decide what the
 * company pays, and the one number nobody should be able to type into a
 * planning grid is the purchase cost.
 */
async function buildDraft(
  supabase: Client,
  upserts: Partial<PsiPlanWeekRow>[],
  existing: Map<string, { purchase_order_id: string | null }>
): Promise<PoDraftLine[]> {
  const wanted = upserts.filter(
    (u) =>
      (u.planned_purchase ?? 0) > 0 &&
      !existing.get(`${u.product_id}|${u.week_start}`)?.purchase_order_id
  );
  if (wanted.length === 0) return [];

  const [{ data: products }, { data: suppliers }, { data: units }] = await Promise.all([
    supabase
      .from("products")
      .select("id, sku, product_name, unit_id, supplier_id, standard_cost_exvat")
      .in("id", [...new Set(wanted.map((w) => w.product_id!))]),
    supabase.from("suppliers").select("id, code, name"),
    supabase.from("units").select("id, code"),
  ]);

  const byId = new Map((products ?? []).map((p) => [p.id, p]));
  const supplierById = new Map((suppliers ?? []).map((s) => [s.id, s]));
  const unitById = new Map((units ?? []).map((u) => [u.id, u.code]));

  return wanted
    .map((row) => {
      const product = byId.get(row.product_id!);
      if (!product) return null;
      const supplier = product.supplier_id ? supplierById.get(product.supplier_id) : undefined;
      return {
        productId: product.id,
        sku: product.sku,
        productName: product.product_name,
        unitCode: unitById.get(product.unit_id ?? "") ?? "",
        supplierId: product.supplier_id,
        supplierCode: supplier?.code ?? "",
        supplierName: supplier?.name ?? "",
        weekStart: row.week_start!,
        quantity: row.planned_purchase!,
        unitCostExVat: product.standard_cost_exvat,
      } satisfies PoDraftLine;
    })
    .filter((line): line is PoDraftLine => line !== null)
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart) || a.sku.localeCompare(b.sku));
}

/**
 * Turns the confirmed draft into real purchase orders.
 *
 * One PO per supplier per week, because that is what a supplier can
 * actually fulfil: a single document, one delivery date, one set of
 * payment terms. Splitting by week as well as supplier keeps the expected
 * date meaningful — a PO covering four weeks of requirement has no
 * delivery date anyone can commit to.
 *
 * Written as drafts, never as issued orders. The planner confirmed the
 * numbers; sending them to a supplier is the Purchase module's decision
 * and a different person's authority.
 */
export async function createPoDraftAction(
  _prev: PoDraftState,
  form: FormData
): Promise<PoDraftState> {
  await requireGroup("execution");

  const productIds = form.getAll("draft_product").map((v) => String(v));
  const weekStarts = form.getAll("draft_week").map((v) => String(v));
  const quantities = form.getAll("draft_qty").map((v) => toNumber(String(v)));

  if (productIds.length === 0) {
    return { ok: false, error: "There is nothing to draft.", created: [], lines: 0 };
  }

  const supabase = await createClient();

  const { data: products, error: productError } = await supabase
    .from("products")
    .select("id, sku, product_name, supplier_id, standard_cost_exvat")
    .in("id", [...new Set(productIds)]);

  if (productError) {
    return { ok: false, error: productError.message, created: [], lines: 0 };
  }

  const byId = new Map((products ?? []).map((p) => [p.id, p]));

  const orphans = [...new Set(productIds)]
    .map((id) => byId.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p) && !p!.supplier_id)
    .map((p) => p.sku);

  if (orphans.length > 0) {
    return {
      ok: false,
      error: `No supplier on ${orphans.join(", ")}. Set one on the product before raising a PO — a purchase order without a supplier is not a document anyone can send.`,
      created: [],
      lines: 0,
    };
  }

  // Grouped by supplier and week; the map key is the PO that will exist.
  const groups = new Map<
    string,
    { supplierId: string; weekStart: string; lines: { productId: string; quantity: number; cost: number }[] }
  >();

  for (let i = 0; i < productIds.length; i++) {
    const product = byId.get(productIds[i]);
    const quantity = quantities[i] ?? 0;
    const weekStart = weekStarts[i] ?? "";
    if (!product || !product.supplier_id || quantity <= 0 || !weekStart) continue;

    const key = `${product.supplier_id}|${weekStart}`;
    const group = groups.get(key) ?? { supplierId: product.supplier_id, weekStart, lines: [] };
    group.lines.push({
      productId: product.id,
      quantity,
      cost: product.standard_cost_exvat,
    });
    groups.set(key, group);
  }

  if (groups.size === 0) {
    return { ok: false, error: "Every draft line had a zero quantity.", created: [], lines: 0 };
  }

  const [{ data: supplierRows }, { data: lastPos }] = await Promise.all([
    supabase.from("suppliers").select("id, code, name, payment_terms_days, currency"),
    supabase.from("purchase_orders").select("po_no").order("po_no", { ascending: false }).limit(1),
  ]);

  const supplierById = new Map(
    (supplierRows ?? []).map((s) => [s.id, s as Pick<SupplierRow, "id" | "code" | "name" | "payment_terms_days" | "currency">])
  );

  const today = todayIso();
  const year = today.slice(0, 4);

  // Numbering lives in the purchasing service so this screen and the
  // Purchase module cannot invent two different schemes for the same
  // series. See the note there on why read-then-write is safe here.
  let poNo = nextDocumentNo("PO", lastPos?.[0]?.po_no, year);

  const created: string[] = [];
  let lineCount = 0;

  for (const group of groups.values()) {
    const supplier = supplierById.get(group.supplierId);

    const header: Partial<PurchaseOrderRow> = {
      po_no: poNo,
      supplier_id: group.supplierId,
      order_date: today,
      expected_date: group.weekStart,
      po_status: "draft",
      receive_status: "not_received",
      payment_terms_days: supplier?.payment_terms_days ?? 30,
      currency: supplier?.currency ?? "THB",
      note: `Raised from the PSI report for the week of ${group.weekStart}.`,
    };

    const { data: po, error: poError } = await supabase
      .from("purchase_orders")
      .insert(header)
      .select("id, po_no")
      .single<Pick<PurchaseOrderRow, "id" | "po_no">>();

    if (poError || !po) {
      return {
        ok: false,
        error: `${poNo}: ${poError?.message ?? "could not be created"}.${created.length > 0 ? ` ${created.join(", ")} were created before this failed.` : ""}`,
        created,
        lines: lineCount,
      };
    }

    const linePayload: Partial<PurchaseOrderLineRow>[] = group.lines.map((line, index) => ({
      purchase_order_id: po.id,
      line_no: index + 1,
      product_id: line.productId,
      quantity_ordered: line.quantity,
      quantity_received: 0,
      unit_cost_exvat: line.cost,
    }));

    const { error: lineError } = await supabase.from("purchase_order_lines").insert(linePayload);

    if (lineError) {
      // Compensating delete, as in the sales action: PostgREST gives no
      // transaction, and a PO with no lines is a document that orders
      // nothing while still appearing in every open-order report.
      await supabase.from("purchase_orders").delete().eq("id", po.id);
      return { ok: false, error: `${poNo} lines: ${lineError.message}. That PO was removed.`, created, lines: lineCount };
    }

    // The link the spec asks for, in the direction PSI -> PO. The other
    // direction needs nothing: the report reads purchase_orders directly,
    // so a PO raised in the Purchase module appears in the P column on
    // its expected week without anyone having to connect the two.
    for (const line of group.lines) {
      await supabase
        .from("psi_plan_weeks")
        .update({ purchase_order_id: po.id, updated_at: new Date().toISOString() })
        .eq("product_id", line.productId)
        .eq("week_start", group.weekStart);
    }

    created.push(po.po_no);
    lineCount += linePayload.length;
    // The next document in the series continues from the one just written,
    // so a save producing several POs numbers them consecutively.
    poNo = nextDocumentNo("PO", po.po_no, year);
  }

  revalidatePath("/reports/psi");
  revalidatePath("/execution/purchase-order");
  return { ok: true, error: null, created, lines: lineCount };
}

/**
 * Saves a category's KPI thresholds.
 *
 * The bands must be ordered, and the database enforces it. Checking here
 * as well is not redundant: a constraint violation surfaces as
 * "psi_cover_bands_ordered", which tells a planner nothing about which
 * number to change.
 */
export async function savePsiKpiAction(
  _prev: PsiKpiState,
  form: FormData
): Promise<PsiKpiState> {
  await requireGroup("reports");

  const categoryId = text(form, "category_id");
  if (!categoryId) return { ok: false, error: "No category selected.", categoryCode: null };

  const min = toNumber(text(form, "min_cover_weeks"));
  const target = toNumber(text(form, "target_cover_weeks"));
  const over = toNumber(text(form, "over_cover_weeks"));
  const expDays = Math.round(toNumber(text(form, "exp_alert_days")));

  if (min < 0 || target <= 0 || over <= 0 || expDays < 0) {
    return { ok: false, error: "Thresholds cannot be negative, and target and over must be above zero.", categoryCode: null };
  }
  if (min > target) {
    return {
      ok: false,
      error: `Order Now (${min}) cannot be above Order Soon (${target}) — the first alert has to fire before the second.`,
      categoryCode: null,
    };
  }
  if (target >= over) {
    return {
      ok: false,
      error: `Over (${over}) must be above Order Soon (${target}), or a product would be short and overstocked at once.`,
      categoryCode: null,
    };
  }

  const supabase = await createClient();

  const { error } = await supabase.from("psi_category_settings").upsert(
    {
      category_id: categoryId,
      min_cover_weeks: min,
      target_cover_weeks: target,
      over_cover_weeks: over,
      exp_alert_days: expDays,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "category_id" }
  );

  if (error) return { ok: false, error: error.message, categoryCode: null };

  const { data: category } = await supabase
    .from("categories")
    .select("code")
    .eq("id", categoryId)
    .maybeSingle();

  revalidatePath("/reports/psi");
  return { ok: true, error: null, categoryCode: (category as { code?: string } | null)?.code ?? null };
}
