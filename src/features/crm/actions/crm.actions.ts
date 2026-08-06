"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/database/services/supabase-server";
import { requireGroup } from "@/lib/session";
import type { CustomerActionState } from "./state";

function text(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}

/**
 * Registers a customer ahead of their first sale.
 *
 * Every other row in `customers` today was created as a side effect of a
 * sales order carrying a Member ID (see sales.actions.ts). This is the
 * first path that writes one directly, for the case that path cannot
 * cover: signing somebody up before they have bought anything. The
 * directory (crm.service.ts) already accounts for a customer with no
 * order — it did not exist before this action had a reason to.
 */
export async function createCustomerAction(
  _prev: CustomerActionState,
  form: FormData
): Promise<CustomerActionState> {
  await requireGroup("execution");

  const name = text(form, "name");
  if (!name) return { ok: false, error: "Customer name is required.", created: null };

  const memberId = text(form, "member_id") || null;

  const supabase = await createClient();
  const { error } = await supabase.from("customers").insert({
    member_id: memberId,
    name,
    phone: text(form, "phone") || null,
    email: text(form, "email") || null,
    tax_id: text(form, "tax_id") || null,
    branch_id: text(form, "branch_id") || null,
    addr_line1: text(form, "addr_line1") || null,
    addr_line2: text(form, "addr_line2") || null,
    subdistrict: text(form, "addr_subdistrict") || null,
    district: text(form, "addr_district") || null,
    province: text(form, "addr_province") || null,
    postcode: text(form, "addr_postcode") || null,
    note: text(form, "note") || null,
  });

  if (error) {
    return {
      ok: false,
      error: error.code === "23505" ? `Member ID "${memberId}" is already in use.` : error.message,
      created: null,
    };
  }

  revalidatePath("/execution/customers");
  return { ok: true, error: null, created: name };
}
