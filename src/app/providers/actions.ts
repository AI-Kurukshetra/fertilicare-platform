"use server";

import { revalidatePath } from "next/cache";
import { ensureOrganization, getWorkspaceContext } from "@/lib/mvp/workspace";
import type { Database } from "@/types/database";

function requiredString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function optionalString(value: FormDataEntryValue | null) {
  const normalized = requiredString(value);
  return normalized.length ? normalized : null;
}

export async function createProviderAction(formData: FormData) {
  const context = await getWorkspaceContext({ requireUser: true });
  const organization = ensureOrganization(context);

  const payload = {
    organization_id: organization.id,
    name: requiredString(formData.get("name")),
    provider_type: requiredString(formData.get("provider_type")),
    specialty: optionalString(formData.get("specialty")),
    email: optionalString(formData.get("email")),
    phone: optionalString(formData.get("phone")),
    city: optionalString(formData.get("city")),
    state: optionalString(formData.get("state")),
    accepting_new_patients: formData.get("accepting_new_patients") === "on",
  } satisfies Database["public"]["Tables"]["providers"]["Insert"];

  await context.db.from("providers").insert(payload);

  revalidatePath("/providers");
  revalidatePath("/dashboard");
}
