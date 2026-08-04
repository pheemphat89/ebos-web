"use server";

import { revalidatePath } from "next/cache";
import { requireCompanySession } from "@/features/dashboard/services/require-session";
import { recordMovement } from "../services/inventory.repository";

export interface AdjustmentFormState {
  error: string | null;
  saved: boolean;
}

/**
 * Manual count correction — the only movement type a user creates
 * directly (purchase/sale movements are written by the Purchasing/Sales
 * actions when a PO is received or an SO is fulfilled).
 */
export async function adjustStockAction(
  productId: string,
  _prev: AdjustmentFormState,
  formData: FormData
): Promise<AdjustmentFormState> {
  const deltaRaw = String(formData.get("quantity_delta") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();

  const quantityDelta = Number(deltaRaw);
  if (deltaRaw === "" || Number.isNaN(quantityDelta) || quantityDelta === 0) {
    return { error: "Enter a non-zero quantity (positive to add, negative to remove).", saved: false };
  }
  if (!note) {
    return { error: "A note is required for adjustments (e.g. \"stock count correction\").", saved: false };
  }

  const { companyId } = await requireCompanySession();
  try {
    await recordMovement(companyId, {
      productId,
      movementType: "adjustment",
      quantityDelta,
      note,
    });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save adjustment.", saved: false };
  }

  revalidatePath("/inventory");
  revalidatePath(`/inventory/${productId}`);
  return { error: null, saved: true };
}
