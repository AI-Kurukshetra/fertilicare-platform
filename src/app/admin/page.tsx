import { WorkspaceShell } from "@/components/workspace-shell";
import pageStyles from "@/components/workspace-page.module.css";
import { getWorkspaceContext } from "@/lib/mvp/workspace";
import { addMembershipAction, createOrganizationAction } from "./actions";

type StatusAggregationRow = {
  status: string | null;
};

type NormalizedStatusRow = {
  status: string;
  count: number;
};

type MembershipListRow = {
  id: string;
  profile_id: string;
  role: string;
  status: string;
  created_at: string;
};

function normalizeStatusRows(rows: StatusAggregationRow[] | null | undefined): NormalizedStatusRow[] {
  const counts = new Map<string, number>();

  (rows ?? []).forEach((row) => {
    const status = row.status ?? "unknown";
    counts.set(status, (counts.get(status) ?? 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([status, count]) => ({ status, count }))
    .sort((a, b) => b.count - a.count);
}

function formatStatusLabel(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

export default async function AdminPage() {
  const context = await getWorkspaceContext({ requireUser: true });
  const organization = context.organization;

  const [employeeProfilesResult, membershipsResult] = organization
    ? await Promise.all([
        context.db
          .from("employee_profiles")
          .select("id", { count: "exact" })
          .eq("organization_id", organization.id),
        context.db
          .from("memberships")
          .select("id, profile_id, role, status, created_at")
          .eq("organization_id", organization.id)
          .order("created_at", { ascending: false }),
      ])
    : [{ data: [], count: 0 }, { data: [] }];

  const employeeProfileIds = (employeeProfilesResult.data ?? []).map((profile) => profile.id);
  const totalEmployees = employeeProfilesResult.count ?? employeeProfileIds.length;
  const hasEmployees = employeeProfileIds.length > 0;

  const [
    claimsCountResult,
    appointmentsCountResult,
    claimsByStatusResult,
    appointmentsByStatusResult,
  ] = hasEmployees
    ? await Promise.all([
        context.db
          .from("claims")
          .select("id", { count: "exact", head: true })
          .in("employee_profile_id", employeeProfileIds),
        context.db
          .from("appointments")
          .select("id", { count: "exact", head: true })
          .in("employee_profile_id", employeeProfileIds),
        context.db
          .from("claims")
          .select("status")
          .in("employee_profile_id", employeeProfileIds),
        context.db
          .from("appointments")
          .select("status")
          .in("employee_profile_id", employeeProfileIds),
      ])
    : [
        { count: 0 },
        { count: 0 },
        { data: [] as StatusAggregationRow[] },
        { data: [] as StatusAggregationRow[] },
      ];

  const memberships = (membershipsResult.data ?? []) as MembershipListRow[];
  const totalClaims = claimsCountResult.count ?? 0;
  const totalAppointments = appointmentsCountResult.count ?? 0;

  const claimsByStatus = normalizeStatusRows(claimsByStatusResult.data);
  const appointmentsByStatus = normalizeStatusRows(appointmentsByStatusResult.data);

  const claimMax = claimsByStatus.length ? Math.max(...claimsByStatus.map((entry) => entry.count)) : 1;
  const appointmentMax = appointmentsByStatus.length
    ? Math.max(...appointmentsByStatus.map((entry) => entry.count))
    : 1;
  const chartWidth = (count: number, max: number) => (max > 0 ? (count / max) * 100 : 0);

  const formatNumber = (value: number) => value.toLocaleString("en-US");

  return (
    <WorkspaceShell
      currentPath="/admin"
      title="Admin"
      description="Org-level metrics, organization creation, and workspace access management."
      userLabel={context.profile?.fullName || context.user?.email || context.user?.id || "Unknown"}
      organizationLabel={context.organization?.name || "No active organization"}
      roleLabel={context.membership?.role || "Authenticated"}
    >
      <div className={pageStyles.stack}>
        <section className={pageStyles.metrics}>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Organization</span>
            <strong className={pageStyles.metricValue}>{organization ? "Active" : "Missing"}</strong>
            <span className={pageStyles.metricHint}>
              {organization ? organization.name : "Create a workspace to unlock admin features"}
            </span>
          </article>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Employees</span>
            <strong className={pageStyles.metricValue}>{formatNumber(totalEmployees)}</strong>
            <span className={pageStyles.metricHint}>Profiles in the current workspace</span>
          </article>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Claims</span>
            <strong className={pageStyles.metricValue}>{formatNumber(totalClaims)}</strong>
            <span className={pageStyles.metricHint}>Claims filed by employees</span>
          </article>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Appointments</span>
            <strong className={pageStyles.metricValue}>{formatNumber(totalAppointments)}</strong>
            <span className={pageStyles.metricHint}>Scheduled visits</span>
          </article>
        </section>

        {!organization ? (
          <section className={pageStyles.callout}>
            This user is signed in but does not have an active organization membership yet. Create an organization here to
            bootstrap the workspace and attach the current user as an employer admin.
          </section>
        ) : null}

        <section className={pageStyles.twoColumn}>
          <article className={pageStyles.panel}>
            <div className={pageStyles.panelHeader}>
              <h3>{organization ? "Workspace overview" : "Create organization"}</h3>
              <p>
                {organization
                  ? "Current organization details and membership entry point."
                  : "Creates an organization and an active employer admin membership for the current user."}
              </p>
            </div>

            {organization ? (
              <div className={pageStyles.list}>
                <div className={pageStyles.listItem}>
                  <p className={pageStyles.listTitle}>{organization.name}</p>
                  <p className={pageStyles.listMeta}>Slug: {organization.slug}</p>
                  <div className={pageStyles.pillRow}>
                    <span className={pageStyles.pill}>{context.membership?.role || "Authenticated"}</span>
                    <span className={pageStyles.pill}>{context.membership?.status || "No status"}</span>
                  </div>
                </div>
              </div>
            ) : (
              <form action={createOrganizationAction} className={pageStyles.form}>
                <div className={pageStyles.field}>
                  <label htmlFor="name">Organization name</label>
                  <input id="name" name="name" className={pageStyles.input} placeholder="Acme Benefits" required />
                </div>
                <div className={pageStyles.field}>
                  <label htmlFor="slug">Organization slug</label>
                  <input
                    id="slug"
                    name="slug"
                    className={pageStyles.input}
                    placeholder="acme-benefits"
                    pattern="[a-z0-9-]+"
                    required
                  />
                </div>
                <button type="submit" className={pageStyles.button}>
                  Create organization
                </button>
              </form>
            )}
          </article>

          <article className={pageStyles.panel}>
            <div className={pageStyles.panelHeader}>
              <h3>Add membership</h3>
              <p>Invite or stage another profile into this organization.</p>
            </div>
            <form action={addMembershipAction} className={pageStyles.form}>
              <div className={pageStyles.field}>
                <label htmlFor="profile_id">Profile ID</label>
                <input
                  id="profile_id"
                  name="profile_id"
                  className={pageStyles.input}
                  placeholder="Supabase profile UUID"
                  required
                />
              </div>
              <div className={pageStyles.field}>
                <label htmlFor="role">Role</label>
                <select id="role" name="role" className={pageStyles.select} defaultValue="employee">
                  <option value="employee">Employee</option>
                  <option value="employer_admin">Employer admin</option>
                  <option value="care_coordinator">Care coordinator</option>
                </select>
              </div>
              <button type="submit" className={pageStyles.button} disabled={!organization}>
                Add membership
              </button>
            </form>
          </article>
        </section>

        {organization ? (
          <>
            <section className={pageStyles.panel}>
              <div className={pageStyles.panelHeader}>
                <h3>Memberships</h3>
                <p>Recent access records for the active organization.</p>
              </div>
              {memberships.length ? (
                <ul className={pageStyles.list}>
                  {memberships.map((membership) => (
                    <li key={membership.id} className={pageStyles.listItem}>
                      <p className={pageStyles.listTitle}>{membership.profile_id}</p>
                      <p className={pageStyles.listMeta}>Added {new Date(membership.created_at).toLocaleDateString("en-US")}</p>
                      <div className={pageStyles.pillRow}>
                        <span className={pageStyles.pill}>{formatStatusLabel(membership.role)}</span>
                        <span className={pageStyles.pill}>{formatStatusLabel(membership.status)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={pageStyles.empty}>No memberships are visible yet.</p>
              )}
            </section>

            <section className={pageStyles.charts}>
              <article className={pageStyles.panel}>
                <div className={pageStyles.panelHeader}>
                  <h3>Claims by status</h3>
                  <p>Distribution of claims in the active organization.</p>
                </div>
                {claimsByStatus.length ? (
                  <div className={pageStyles.chart}>
                    {claimsByStatus.map((entry, index) => (
                      <div key={`${entry.status}-${index}`} className={pageStyles.chartRow}>
                        <div className={pageStyles.chartRowLabel}>
                          <span>{formatStatusLabel(entry.status)}</span>
                          <span className={pageStyles.chartRowValue}>{formatNumber(entry.count)}</span>
                        </div>
                        <div className={pageStyles.chartBar}>
                          <div
                            className={pageStyles.chartBarFill}
                            style={{ width: `${chartWidth(entry.count, claimMax)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={pageStyles.empty}>No claims data is available yet.</p>
                )}
              </article>

              <article className={pageStyles.panel}>
                <div className={pageStyles.panelHeader}>
                  <h3>Appointments by status</h3>
                  <p>Recent appointments grouped by their status.</p>
                </div>
                {appointmentsByStatus.length ? (
                  <div className={pageStyles.chart}>
                    {appointmentsByStatus.map((entry, index) => (
                      <div key={`${entry.status}-${index}`} className={pageStyles.chartRow}>
                        <div className={pageStyles.chartRowLabel}>
                          <span>{formatStatusLabel(entry.status)}</span>
                          <span className={pageStyles.chartRowValue}>{formatNumber(entry.count)}</span>
                        </div>
                        <div className={pageStyles.chartBar}>
                          <div
                            className={pageStyles.chartBarFill}
                            style={{ width: `${chartWidth(entry.count, appointmentMax)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={pageStyles.empty}>No appointment activity is tracked yet.</p>
                )}
              </article>
            </section>
          </>
        ) : null}
      </div>
    </WorkspaceShell>
  );
}
