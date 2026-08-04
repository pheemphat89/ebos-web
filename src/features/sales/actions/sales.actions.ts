"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireCompanySession } from "@/features/dashboard/services/require-session";
import { createSalesOrder, setSalesOrderStatus, fulfillSalesOrder } from "../services/sales.repository";

export interface SalesOrderFormState {
  error: string | null;
}

interface RawLine {
  productId?: string;
  quantity?: string;
  unitAmount?: string;
}

function parseLines(raw: string): { lines: { productId: string; quantity: number; unitPriceIncVat: number }[] } | { error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: "Could not read order lines." };
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    return { error: "Add at least one line item." };
  }

  const lines: { productId: string; quantity: number; unitPriceIncVat: number }[] = [];
  for (const [i, row] of (parsed as RawLine[]).entries()) {
    const productId = row.productId?.trim();
    if (!productId) return { error: `Line ${i + 1}: choose a product.` };

    const quantity = Number(row.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) return { error: `Line ${i + 1}: quantity must be greater than 0.` };

    const unitPriceIncVat = Number(row.unitAmount);
    if (!Number.isFinite(unitPriceIncVat) || unitPriceIncVat < 0) {
      return { error: `Line ${i + 1}: unit price must be a non-negative number.` };
    }

    lines.push({ productId, quantity, unitPriceIncVat });
  }

  return { lines };
}

export async function createSalesOrderAction(
  _prev: SalesOrderFormState,
  formData: FormData
): Promise<SalesOrderFormState> {
  const customerName = String(formData.get("customer_name") ?? "").trim();
  const orderDate = String(formData.get("order_date") ?? "").trim();
  if (!customerName) return { error: "Customer name is required." };
  if (!orderDate) return { error: "Order date is required." };

  const parsed = parseLines(String(formData.get("lines") ?? ""));
  if ("error" in parsed) return { error: parsed.error };

  const { companyId } = await requireCompanySession();
  let orderId: string;
  try {
    orderId = await createSalesOrder(companyId, { customerName, orderDate, lines: parsed.lines });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not create sales order." };
  }

  revalidatePath("/sales");
  redirect(`/sales/${orderId}` as never);
}

export async function confirmSalesOrderAction(id: string): Promise<void> {
  const { companyId } = await requireCompanySession();
  await setSalesOrderStatus(companyId, id, "confirmed");
  revalidatePath("/sales");
  revalidatePath(`/sales/${id}`);
}

export async function cancelSalesOrderAction(id: string): Promise<void> {
  const { companyId } = await requireCompanySession();
  await setSalesOrderStatus(companyId, id, "cancelled");
  revalidatePath("/sales");
  revalidatePath(`/sales/${id}`);
}

export interface FulfillState {
  error: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- signature matches useActionState's (state, ...) contract after .bind(null, id)
export async function fulfillSalesOrderAction(id: string, _prev: FulfillState): Promise<FulfillState> {
  const { companyId } = await requireCompanySession();
  try {
    await fulfillSalesOrder(companyId, id);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not fulfill order." };
  }

  revalidatePath("/sales");
  revalidatePath(`/sales/${id}`);
  revalidatePath("/inventory");
  return { error: null };
}
