"use server";

import { revalidatePath } from "next/cache";
import { ensureOrganization, getWorkspaceContext } from "@/lib/mvp/workspace";
import type { AppRole, Database } from "@/types/database";

function requiredString(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim() : "";
}

function toAppRole(value: FormDataEntryValue | null): AppRole {
  const normalized = requiredString(value);
  const roles: AppRole[] = ["employee", "employer_admin", "care_coordinator"];

  if (roles.includes(normalized as AppRole)) {
    return normalized as AppRole;
  }

  throw new Error("Invalid membership role.");
}

export async function createOrganizationAction(formData: FormData) {
  const context = await getWorkspaceContext({ requireUser: true });

  if (!context.user) {
    return;
  }

  const name = requiredString(formData.get("name"));
  const slug = requiredString(formData.get("slug")).toLowerCase();

  const organizationPayload = {
    name,
    slug,
    created_by: context.user.id,
  } satisfies Database["public"]["Tables"]["organizations"]["Insert"];

  const { data: organization } = await context.db
    .from("organizations")
    .insert(organizationPayload)
    .select("id")
    .single();

  if (organization?.id) {
    const membershipPayload = {
      organization_id: organization.id,
      profile_id: context.user.id,
      role: "employer_admin",
      status: "active",
    } satisfies Database["public"]["Tables"]["memberships"]["Insert"];

    await context.db.from("memberships").insert(membershipPayload);
  }

  revalidatePath("/admin");
  revalidatePath("/dashboard");
}

export async function addMembershipAction(formData: FormData) {
  const context = await getWorkspaceContext({ requireUser: true });
  const organization = ensureOrganization(context);

  const payload = {
    organization_id: organization.id,
    profile_id: requiredString(formData.get("profile_id")),
    role: toAppRole(formData.get("role")),
    status: "invited",
  } satisfies Database["public"]["Tables"]["memberships"]["Insert"];

  await context.db.from("memberships").insert(payload);

  revalidatePath("/admin");
}
