"use server";

import { revalidatePath } from "next/cache";
import { ensureEmployeeProfile, getWorkspaceContext } from "@/lib/mvp/workspace";
import type { Database } from "@/types/database";

function requiredString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function optionalString(value: FormDataEntryValue | null) {
  const normalized = requiredString(value);
  return normalized.length ? normalized : null;
}

function toTimestamp(value: FormDataEntryValue | null) {
  const normalized = requiredString(value);
  return normalized ? new Date(normalized).toISOString() : null;
}

export async function requestAppointmentAction(formData: FormData) {
  const context = await getWorkspaceContext({ requireUser: true });
  const employeeProfile = ensureEmployeeProfile(context);

  if (!context.user) {
    return;
  }

  const scheduledAt = toTimestamp(formData.get("scheduled_at"));

  if (!scheduledAt) {
    throw new Error("scheduled_at is required");
  }

  const payload = {
    employee_profile_id: employeeProfile.id,
    provider_id: requiredString(formData.get("provider_id")),
    created_by: context.user.id,
    appointment_type: requiredString(formData.get("appointment_type")),
    scheduled_at: scheduledAt,
    ends_at: toTimestamp(formData.get("ends_at")),
    location: optionalString(formData.get("location")),
    notes: optionalString(formData.get("notes")),
    status: "scheduled",
  } satisfies Database["public"]["Tables"]["appointments"]["Insert"];

  await context.db.from("appointments").insert(payload);

  revalidatePath("/appointments");
  revalidatePath("/dashboard");
}

