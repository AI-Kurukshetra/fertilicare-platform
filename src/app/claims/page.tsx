import { WorkspaceShell } from "@/components/workspace-shell";
import pageStyles from "@/components/workspace-page.module.css";
import { createClaimAction } from "./actions";
import { formatCurrencyFromCents, formatDate, getWorkspaceContext } from "@/lib/mvp/workspace";

type ClaimRow = {
  id: string;
  claim_number: string;
  status: string;
  service_date: string;
  amount_cents: number;
  currency: string;
  providers?: { name: string } | { name: string }[] | null;
};

type EnrollmentOption = {
  id: string;
  member_number: string | null;
  coverage_level: string;
};

type ProviderOption = {
  id: string;
  name: string;
};

export default async function ClaimsPage() {
  const context = await getWorkspaceContext({ requireUser: true });
  const organization = context.organization;

  const [claimsResult, providersResult, enrollmentsResult] = await Promise.all([
    context.db
      .from("claims")
      .select("id, claim_number, status, service_date, amount_cents, currency, providers(name)")
      .order("created_at", { ascending: false })
      .limit(10),
    organization
      ? context.db
          .from("providers")
          .select("id, name")
          .eq("organization_id", organization.id)
          .order("name", { ascending: true })
      : Promise.resolve({ data: [] }),
    context.db
      .from("benefit_enrollments")
      .select("id, member_number, coverage_level")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const claims = (claimsResult.data ?? []) as ClaimRow[];
  const providers = (providersResult.data ?? []) as ProviderOption[];
  const enrollments = (enrollmentsResult.data ?? []) as EnrollmentOption[];

  return (
    <WorkspaceShell
      currentPath="/claims"
      title="Claims"
      description="Claim intake scaffold with typed server-side summaries and a create-claim Server Action."
      userLabel={context.profile?.fullName || context.user?.email || context.user?.id || "Unknown"}
      organizationLabel={context.organization?.name || "No active organization"}
      roleLabel={context.membership?.role || "Authenticated"}
    >
      <div className={pageStyles.stack}>
        <section className={pageStyles.metrics}>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Claims</span>
            <strong className={pageStyles.metricValue}>{claims.length}</strong>
            <span className={pageStyles.metricHint}>Visible submissions</span>
          </article>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Draft claims</span>
            <strong className={pageStyles.metricValue}>{claims.filter((claim) => claim.status === "draft").length}</strong>
            <span className={pageStyles.metricHint}>Ready for follow-up actions</span>
          </article>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Enrollments available</span>
            <strong className={pageStyles.metricValue}>{enrollments.length}</strong>
            <span className={pageStyles.metricHint}>Options for linking coverage</span>
          </article>
        </section>

        {!context.employeeProfile ? (
          <section className={pageStyles.callout}>
            Claims require an employee profile for the signed-in user. The scaffold is ready, but inserts will stay blocked until that record exists.
          </section>
        ) : null}

        <section className={pageStyles.twoColumn}>
          <article className={pageStyles.panel}>
            <div className={pageStyles.panelHeader}>
              <h3>Claim backlog</h3>
              <p>Loaded server-side from `claims`.</p>
            </div>
            {claims.length ? (
              <ul className={pageStyles.list}>
                {claims.map((claim) => (
                  <li key={claim.id} className={pageStyles.listItem}>
                    <p className={pageStyles.listTitle}>{claim.claim_number}</p>
                    <p className={pageStyles.listMeta}>
                      {formatCurrencyFromCents(claim.amount_cents, claim.currency)} for {formatDate(claim.service_date)}
                    </p>
                    <div className={pageStyles.pillRow}>
                      <span className={pageStyles.pill}>{claim.status}</span>
                      <span className={pageStyles.pill}>{getProviderName(claim.providers) || "Provider not linked"}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={pageStyles.empty}>No claims are visible yet.</p>
            )}
          </article>

          <article className={pageStyles.panel}>
            <div className={pageStyles.panelHeader}>
              <h3>Create claim</h3>
              <p>Server Action insert into `claims`.</p>
            </div>
            <form action={createClaimAction} className={pageStyles.form}>
              <div className={pageStyles.fieldGrid}>
                <div className={pageStyles.field}>
                  <label htmlFor="claim_number">Claim number</label>
                  <input id="claim_number" name="claim_number" className={pageStyles.input} placeholder="CLM-1001" required />
                </div>
                <div className={pageStyles.field}>
                  <label htmlFor="service_date">Service date</label>
                  <input id="service_date" name="service_date" type="date" className={pageStyles.input} required />
                </div>
              </div>
              <div className={pageStyles.fieldGrid}>
                <div className={pageStyles.field}>
                  <label htmlFor="amount_cents">Amount in cents</label>
                  <input id="amount_cents" name="amount_cents" type="number" min="0" className={pageStyles.input} required />
                </div>
                <div className={pageStyles.field}>
                  <label htmlFor="provider_id">Provider</label>
                  <select id="provider_id" name="provider_id" className={pageStyles.select} defaultValue="">
                    <option value="">Optional provider link</option>
                    {providers.map((provider) => (
                      <option key={provider.id} value={provider.id}>
                        {provider.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className={pageStyles.field}>
                <label htmlFor="benefit_enrollment_id">Benefit enrollment</label>
                <select id="benefit_enrollment_id" name="benefit_enrollment_id" className={pageStyles.select} defaultValue="">
                  <option value="">Optional enrollment link</option>
                  {enrollments.map((enrollment) => (
                    <option key={enrollment.id} value={enrollment.id}>
                      {enrollment.member_number || enrollment.coverage_level}
                    </option>
                  ))}
                </select>
              </div>
              <div className={pageStyles.fieldGrid}>
                <div className={pageStyles.field}>
                  <label htmlFor="diagnosis_code">Diagnosis code</label>
                  <input id="diagnosis_code" name="diagnosis_code" className={pageStyles.input} />
                </div>
                <div className={pageStyles.field}>
                  <label htmlFor="procedure_code">Procedure code</label>
                  <input id="procedure_code" name="procedure_code" className={pageStyles.input} />
                </div>
              </div>
              <div className={pageStyles.field}>
                <label htmlFor="notes">Notes</label>
                <textarea id="notes" name="notes" className={pageStyles.textarea} />
              </div>
              <button type="submit" className={pageStyles.button} disabled={!context.employeeProfile}>
                Create claim
              </button>
            </form>
          </article>
        </section>
      </div>
    </WorkspaceShell>
  );
}

function getProviderName(value: { name: string } | { name: string }[] | null | undefined) {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0]?.name ?? null : value.name;
}
