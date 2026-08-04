"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCompanySession } from "@/features/dashboard/services/require-session";
import {
  createPurchaseOrder,
  setPurchaseOrderStatus,
  receivePurchaseOrder,
} from "../services/purchasing.repository";

export interface PurchaseOrderFormState {
  error: string | null;
}

interface RawLine {
  productId?: string;
  quantity?: string;
  unitAmount?: string;
}

function parseLines(raw: string): { lines: { productId: string; quantity: number; unitCost: number }[] } | { error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: "Could not read order lines." };
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    return { error: "Add at least one line item." };
  }

  const lines: { productId: string; quantity: number; unitCost: number }[] = [];
  for (const [i, row] of (parsed as RawLine[]).entries()) {
    const productId = row.productId?.trim();
    if (!productId) return { error: `Line ${i + 1}: choose a product.` };

    const quantity = Number(row.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) return { error: `Line ${i + 1}: quantity must be greater than 0.` };

    const unitCost = Number(row.unitAmount);
    if (!Number.isFinite(unitCost) || unitCost < 0) return { error: `Line ${i + 1}: unit cost must be a non-negative number.` };

    lines.push({ productId, quantity, unitCost });
  }

  return { lines };
}

export async function createPurchaseOrderAction(
  _prev: PurchaseOrderFormState,
  formData: FormData
): Promise<PurchaseOrderFormState> {
  const supplierId = String(formData.get("supplier_id") ?? "").trim();
  const orderDate = String(formData.get("order_date") ?? "").trim();
  if (!supplierId) return { error: "Choose a supplier." };
  if (!orderDate) return { error: "Order date is required." };

  const parsed = parseLines(String(formData.get("lines") ?? ""));
  if ("error" in parsed) return { error: parsed.error };

  const { companyId } = await requireCompanySession();
  let orderId: string;
  try {
    orderId = await createPurchaseOrder(companyId, { supplierId, orderDate, lines: parsed.lines });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not create purchase order." };
  }

  revalidatePath("/purchasing");
  redirect(`/purchasing/${orderId}` as never);
}

export async function markOrderedAction(id: string): Promise<void> {
  const { companyId } = await requireCompanySession();
  await setPurchaseOrderStatus(companyId, id, "ordered");
  revalidatePath("/purchasing");
  revalidatePath(`/purchasing/${id}`);
}

export async function cancelPurchaseOrderAction(id: string): Promise<void> {
  const { companyId } = await requireCompanySession();
  await setPurchaseOrderStatus(companyId, id, "cancelled");
  revalidatePath("/purchasing");
  revalidatePath(`/purchasing/${id}`);
}

export async function receivePurchaseOrderAction(id: string): Promise<void> {
  const { companyId } = await requireCompanySession();
  await receivePurchaseOrder(companyId, id);
  revalidatePath("/purchasing");
  revalidatePath(`/purchasing/${id}`);
  revalidatePath("/inventory");
  revalidatePath("/costing");
  revalidatePath("/products");
}
