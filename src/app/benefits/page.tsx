import { WorkspaceShell } from "@/components/workspace-shell";
import pageStyles from "@/components/workspace-page.module.css";
import { createBenefitPlanAction } from "./actions";
import { formatDate, getWorkspaceContext } from "@/lib/mvp/workspace";

type BenefitPlanRow = {
  id: string;
  name: string;
  plan_type: string;
  carrier_name: string;
  status: string;
  coverage_start_date: string;
  coverage_end_date: string | null;
};

type EnrollmentRow = {
  id: string;
  status: string;
  coverage_level: string;
  effective_date: string;
  member_number: string | null;
};

export default async function BenefitsPage() {
  const context = await getWorkspaceContext({ requireUser: true });
  const organization = context.organization;

  const [plansResult, enrollmentsResult] = organization
    ? await Promise.all([
        context.db
          .from("benefit_plans")
          .select("id, name, plan_type, carrier_name, status, coverage_start_date, coverage_end_date")
          .eq("organization_id", organization.id)
          .order("created_at", { ascending: false }),
        context.db
          .from("benefit_enrollments")
          .select("id, status, coverage_level, effective_date, member_number")
          .order("created_at", { ascending: false })
          .limit(8),
      ])
    : [{ data: [] }, { data: [] }];

  const plans = (plansResult.data ?? []) as BenefitPlanRow[];
  const enrollments = (enrollmentsResult.data ?? []) as EnrollmentRow[];

  return (
    <WorkspaceShell
      currentPath="/benefits"
      title="Benefits"
      description="Plan management and enrollment scaffolding backed by Server Components and a create-plan Server Action."
      userLabel={context.profile?.fullName || context.user?.email || context.user?.id || "Unknown"}
      organizationLabel={context.organization?.name || "No active organization"}
      roleLabel={context.membership?.role || "Authenticated"}
    >
      <div className={pageStyles.stack}>
        <section className={pageStyles.metrics}>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Plans</span>
            <strong className={pageStyles.metricValue}>{plans.length}</strong>
            <span className={pageStyles.metricHint}>Visible benefit plans</span>
          </article>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Active plans</span>
            <strong className={pageStyles.metricValue}>{plans.filter((plan) => plan.status === "active").length}</strong>
            <span className={pageStyles.metricHint}>Currently active offerings</span>
          </article>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Enrollments</span>
            <strong className={pageStyles.metricValue}>{enrollments.length}</strong>
            <span className={pageStyles.metricHint}>Recent accessible enrollment records</span>
          </article>
        </section>

        {!organization ? (
          <section className={pageStyles.callout}>
            This route is ready, but the signed-in user does not have an active organization membership yet. Create one from `/admin` first.
          </section>
        ) : null}

        <section className={pageStyles.twoColumn}>
          <article className={pageStyles.panel}>
            <div className={pageStyles.panelHeader}>
              <h3>Plan catalog</h3>
              <p>Loaded server-side from `benefit_plans`.</p>
            </div>
            {plans.length ? (
              <div className={pageStyles.tableWrap}>
                <table className={pageStyles.table}>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Carrier</th>
                      <th>Status</th>
                      <th>Coverage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plans.map((plan) => (
                      <tr key={plan.id}>
                        <td>{plan.name}</td>
                        <td>{plan.plan_type}</td>
                        <td>{plan.carrier_name}</td>
                        <td>{plan.status}</td>
                        <td>
                          {formatDate(plan.coverage_start_date)}
                          {plan.coverage_end_date ? ` to ${formatDate(plan.coverage_end_date)}` : " onward"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className={pageStyles.empty}>No plans yet. Use the form to create the first one.</p>
            )}
          </article>

          <article className={pageStyles.panel}>
            <div className={pageStyles.panelHeader}>
              <h3>Create benefit plan</h3>
              <p>Server Action insert into `benefit_plans`.</p>
            </div>
            <form action={createBenefitPlanAction} className={pageStyles.form}>
              <div className={pageStyles.field}>
                <label htmlFor="name">Plan name</label>
                <input id="name" name="name" className={pageStyles.input} required />
              </div>
              <div className={pageStyles.fieldGrid}>
                <div className={pageStyles.field}>
                  <label htmlFor="plan_type">Plan type</label>
                  <input id="plan_type" name="plan_type" className={pageStyles.input} placeholder="Medical" required />
                </div>
                <div className={pageStyles.field}>
                  <label htmlFor="carrier_name">Carrier</label>
                  <input id="carrier_name" name="carrier_name" className={pageStyles.input} placeholder="Aetna" required />
                </div>
              </div>
              <div className={pageStyles.fieldGrid}>
                <div className={pageStyles.field}>
                  <label htmlFor="plan_code">Plan code</label>
                  <input id="plan_code" name="plan_code" className={pageStyles.input} />
                </div>
                <div className={pageStyles.field}>
                  <label htmlFor="coverage_start_date">Coverage start</label>
                  <input id="coverage_start_date" name="coverage_start_date" type="date" className={pageStyles.input} required />
                </div>
              </div>
              <button type="submit" className={pageStyles.button} disabled={!organization}>
                Create plan
              </button>
            </form>
          </article>
        </section>

        <section className={pageStyles.panel}>
          <div className={pageStyles.panelHeader}>
            <h3>Recent enrollments</h3>
            <p>RLS-scoped enrollment access.</p>
          </div>
          {enrollments.length ? (
            <ul className={pageStyles.list}>
              {enrollments.map((enrollment) => (
                <li key={enrollment.id} className={pageStyles.listItem}>
                  <p className={pageStyles.listTitle}>{enrollment.coverage_level}</p>
                  <p className={pageStyles.listMeta}>
                    Effective {formatDate(enrollment.effective_date)} · {enrollment.member_number || "Member number pending"}
                  </p>
                  <div className={pageStyles.pillRow}>
                    <span className={pageStyles.pill}>{enrollment.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className={pageStyles.empty}>No enrollment records are visible yet.</p>
          )}
        </section>
      </div>
    </WorkspaceShell>
  );
}
