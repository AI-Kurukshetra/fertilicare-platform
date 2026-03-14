"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ensureEmployeeProfile, getWorkspaceContext } from "@/lib/mvp/workspace";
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
  if (!normalized) {
    return null;
  }

  const parsed = Number.parseInt(normalized, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export async function createClaimAction(formData: FormData) {
  const context = await getWorkspaceContext({ requireUser: true });
  const employeeProfile = ensureEmployeeProfile(context);

  if (!context.user) {
    return;
  }

  const benefitEnrollmentId = optionalString(formData.get("benefit_enrollment_id"));
  const providerId = optionalString(formData.get("provider_id"));
  const claimNumber = requiredString(formData.get("claim_number"));
  const serviceDate = requiredString(formData.get("service_date"));
  const amountCents = optionalInteger(formData.get("amount_cents")) ?? 0;
  const diagnosisCode = optionalString(formData.get("diagnosis_code"));
  const procedureCode = optionalString(formData.get("procedure_code"));
  const notes = optionalString(formData.get("notes"));

  const claimInsert: Database["public"]["Tables"]["claims"]["Insert"] = {
    employee_profile_id: employeeProfile.id,
    benefit_enrollment_id: benefitEnrollmentId,
    provider_id: providerId,
    created_by: context.user.id,
    claim_number: claimNumber,
    service_date: serviceDate,
    amount_cents: amountCents,
    approved_amount_cents: 0,
    currency: "USD",
    diagnosis_code: diagnosisCode,
    procedure_code: procedureCode,
    notes,
    status: "draft",
  };

  // The generated Database type is missing relationship metadata required by the current Supabase client.
  const db = context.db as SupabaseClient;

  await db.from("claims").insert(claimInsert);

  revalidatePath("/claims");
  revalidatePath("/documents");
  revalidatePath("/dashboard");
}
