"use server";

import { revalidatePath } from "next/cache";
import { getWorkspaceContext } from "@/lib/mvp/workspace";
import type { Database } from "@/types/database";

function requiredString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function optionalString(value: FormDataEntryValue | null) {
  const normalized = requiredString(value);
  return normalized.length ? normalized : null;
}

function optionalInteger(value: FormDataEntryValue | null) {
  const normalized = requiredString(value);
  return normalized ? Number.parseInt(normalized, 10) : 0;
}

export async function createClaimDocumentAction(formData: FormData) {
  const context = await getWorkspaceContext({ requireUser: true });

  if (!context.user) {
    return;
  }

  const payload = {
    claim_id: requiredString(formData.get("claim_id")),
    uploaded_by: context.user.id,
    document_type: requiredString(formData.get("document_type")),
    file_name: requiredString(formData.get("file_name")),
    storage_path: requiredString(formData.get("storage_path")),
    mime_type: optionalString(formData.get("mime_type")),
    size_bytes: optionalInteger(formData.get("size_bytes")),
  } satisfies Database["public"]["Tables"]["claim_documents"]["Insert"];

  await context.db.from("claim_documents").insert(payload);

  revalidatePath("/documents");
  revalidatePath("/claims");
  revalidatePath("/dashboard");
}
