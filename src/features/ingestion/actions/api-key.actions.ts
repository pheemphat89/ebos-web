"use server";

import { revalidatePath } from "next/cache";
import { requireCompanySession } from "@/features/dashboard/services/require-session";
import { createApiKey, revokeApiKey } from "../services/api-key.service";

export interface ApiKeyFormState {
  error: string | null;
  /** Returned once, on creation only — never retrievable again afterwards. */
  plaintext: string | null;
}

export async function createApiKeyAction(
  _prev: ApiKeyFormState,
  formData: FormData
): Promise<ApiKeyFormState> {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Give the key a name so you can recognise it later.", plaintext: null };

  const { companyId } = await requireCompanySession();
  try {
    const { plaintext } = await createApiKey(companyId, name);
    revalidatePath("/data-sources/api");
    return { error: null, plaintext };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not create the key.", plaintext: null };
  }
}

export async function revokeApiKeyAction(keyId: string): Promise<void> {
  const { companyId } = await requireCompanySession();
  await revokeApiKey(companyId, keyId);
  revalidatePath("/data-sources/api");
}
