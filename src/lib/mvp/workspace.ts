import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type WorkspaceRole = "employee" | "employer_admin" | "care_coordinator";

export type WorkspaceProfile = {
  id: string;
  fullName: string | null;
  phone: string | null;
};

export type WorkspaceOrganization = {
  id: string;
  name: string;
  slug: string;
};

export type WorkspaceMembership = {
  id: string;
  role: WorkspaceRole;
  status: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
};

export type WorkspaceEmployeeProfile = {
  id: string;
  organizationId: string;
  employeeNumber: string;
  department: string | null;
  jobTitle: string | null;
  eligibilityStatus: string;
};

type QueryCapableSupabase = Awaited<ReturnType<typeof createServerSupabaseClient>>;

export type WorkspaceContext = {
  db: QueryCapableSupabase;
  user: { id: string; email: string | null } | null;
  profile: WorkspaceProfile | null;
  organization: WorkspaceOrganization | null;
  membership: WorkspaceMembership | null;
  employeeProfile: WorkspaceEmployeeProfile | null;
};

type MembershipRow = {
  id: string;
  role: WorkspaceRole;
  status: string;
  organization_id: string;
  organizations?: WorkspaceOrganization | WorkspaceOrganization[] | null;
};

type EmployeeProfileRow = {
  id: string;
  organization_id: string;
  employee_number: string;
  department: string | null;
  job_title: string | null;
  eligibility_status: string;
};

function unwrapOrganization(
  organizations: WorkspaceOrganization | WorkspaceOrganization[] | null | undefined,
) {
  if (!organizations) {
    return null;
  }

  return Array.isArray(organizations) ? organizations[0] ?? null : organizations;
}

export async function getWorkspaceContext(options?: { requireUser?: boolean }) {
  const requireUser = options?.requireUser ?? true;
  const db = await createServerSupabaseClient();
  const {
    data: { user },
  } = await db.auth.getUser();

  if (!user) {
    if (requireUser) {
      redirect("/?needSignIn=1");
    }

    return {
      db,
      user: null,
      profile: null,
      organization: null,
      membership: null,
      employeeProfile: null,
    } satisfies WorkspaceContext;
  }

  const [{ data: profileData }, { data: membershipData }] = await Promise.all([
    db
      .from("profiles")
      .select("id, full_name, phone")
      .eq("id", user.id)
      .maybeSingle(),
    db
      .from("memberships")
      .select("id, role, status, organization_id, organizations(id, name, slug)")
      .eq("profile_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  const membershipRow = (membershipData ?? null) as MembershipRow | null;
  const organization = unwrapOrganization(membershipRow?.organizations);

  const employeeProfileQuery = organization
    ? db
        .from("employee_profiles")
        .select("id, organization_id, employee_number, department, job_title, eligibility_status")
        .eq("profile_id", user.id)
        .eq("organization_id", organization.id)
        .limit(1)
        .maybeSingle()
    : Promise.resolve({ data: null });

  const { data: employeeProfileData } = await employeeProfileQuery;

  return {
    db,
    user: {
      id: user.id,
      email: user.email ?? null,
    },
    profile: profileData
      ? {
          id: String(profileData.id),
          fullName: profileData.full_name ?? null,
          phone: profileData.phone ?? null,
        }
      : null,
    organization: organization
      ? {
          id: String(organization.id),
          name: String(organization.name),
          slug: String(organization.slug),
        }
      : null,
    membership: membershipRow && organization
      ? {
          id: String(membershipRow.id),
          role: membershipRow.role,
          status: String(membershipRow.status),
          organizationId: String(membershipRow.organization_id),
          organizationName: String(organization.name),
          organizationSlug: String(organization.slug),
        }
      : null,
    employeeProfile: employeeProfileData
      ? normalizeEmployeeProfile(employeeProfileData as EmployeeProfileRow)
      : null,
  } satisfies WorkspaceContext;
}

export function ensureOrganization(context: WorkspaceContext) {
  if (!context.organization) {
    throw new Error("No active organization found for the current user.");
  }

  return context.organization;
}

export function ensureEmployeeProfile(context: WorkspaceContext) {
  if (!context.employeeProfile) {
    throw new Error("No employee profile found for the current user.");
  }

  return context.employeeProfile;
}

export function formatDate(value: string | null | undefined) {
  if (!value) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(new Date(value));
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) {
    return "Not scheduled";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatCurrencyFromCents(amountInCents: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amountInCents / 100);
}

function normalizeEmployeeProfile(row: EmployeeProfileRow): WorkspaceEmployeeProfile {
  return {
    id: String(row.id),
    organizationId: String(row.organization_id),
    employeeNumber: String(row.employee_number),
    department: row.department ?? null,
    jobTitle: row.job_title ?? null,
    eligibilityStatus: String(row.eligibility_status),
  };
}



