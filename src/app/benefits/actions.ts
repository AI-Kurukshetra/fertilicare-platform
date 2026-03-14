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

export async function createBenefitPlanAction(formData: FormData) {
  const context = await getWorkspaceContext({ requireUser: true });
  const organization = ensureOrganization(context);

  const payload = {
    organization_id: organization.id,
    name: requiredString(formData.get("name")),
    plan_code: optionalString(formData.get("plan_code")),
    plan_type: requiredString(formData.get("plan_type")),
    carrier_name: requiredString(formData.get("carrier_name")),
    coverage_start_date: requiredString(formData.get("coverage_start_date")),
    status: "draft",
  } satisfies Database["public"]["Tables"]["benefit_plans"]["Insert"];

  await context.db.from("benefit_plans").insert(payload);

  revalidatePath("/benefits");
  revalidatePath("/dashboard");
}
