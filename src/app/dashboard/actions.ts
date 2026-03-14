"use server";

import { revalidatePath } from "next/cache";
import { getWorkspaceContext } from "@/lib/mvp/workspace";
import type { Database } from "@/types/database";

function optionalString(value: FormDataEntryValue | null) {
  const normalized = typeof value === "string" ? value.trim() : "";
  return normalized.length ? normalized : null;
}

export async function saveDashboardProfileAction(formData: FormData) {
  const context = await getWorkspaceContext({ requireUser: true });

  if (!context.user) {
    return;
  }

  const payload = {
    id: context.user.id,
    full_name: optionalString(formData.get("full_name")),
    phone: optionalString(formData.get("phone")),
  } satisfies Database["public"]["Tables"]["profiles"]["Insert"];

  await context.db.from("profiles").upsert(payload);

  revalidatePath("/dashboard");
}
