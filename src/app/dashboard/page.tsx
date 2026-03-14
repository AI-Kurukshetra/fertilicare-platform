import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import styles from "./page.module.css";
import {
  formatCurrencyFromCents,
  formatDate,
  getWorkspaceContext,
} from "@/lib/mvp/workspace";
import { getSupabaseConfig } from "@/lib/supabase/config";
import type { Database, EnrollmentStatus, Json } from "@/types/database";

type ProjectRow = {
  id: string;
  title: string;
  status: string;
  progress: number;
  owner_name: string | null;
  description: string | null;
};

type ActivityRow = {
  id: string;
  event: string;
  created_at: string;
  project_id: string;
  projects?: { title: string } | { title: string }[] | null;
};

type AppointmentRow = {
  id: string;
  appointment_type: string;
  scheduled_at: string;
  status: string;
  location: string | null;
  providers?: { name: string } | { name: string }[] | null;
};

type ClaimRow = {
  id: string;
  claim_number: string;
  status: string;
  service_date: string;
  amount_cents: number;
  currency: string;
  providers?: { name: string } | { name: string }[] | null;
};

type BenefitPlanSummary = {
  id: string;
  name: string;
  plan_type: string;
  carrier_name: string;
  metadata: Json;
};

type BenefitEnrollmentRow = {
  id: string;
  benefit_plan_id: string;
  status: EnrollmentStatus;
  coverage_level: string;
  effective_date: string;
  termination_date: string | null;
  member_number: string | null;
  benefit_plans?: BenefitPlanSummary | null;
};

type ClaimUsageRow = {
  benefit_enrollment_id: string | null;
  amount_cents: number;
};

type PlanLimit = {
  amountCents: number;
  label: string;
};

type RemainingLimitRow = {
  enrollmentId: string;
  planName: string;
  limitLabel: string;
  limitAmountCents: number;
  usageCents: number;
  remainingCents: number;
};

type CoverageItem = {
  id: string;
  title: string;
  detail: string;
  amountLabel: string;
  progressPercent: number;
  footnote: string;
  accent: "pink" | "blue";
};

type CoordinatorRow = {
  id: string;
  profiles?: { full_name: string | null } | { full_name: string | null }[] | null;
};

type SummaryCard = {
  label: string;
  value: string;
  hint: string;
  icon: "money" | "heart" | "calendar" | "claim";
};

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/providers", label: "Providers" },
  { href: "/benefits", label: "Benefits" },
  { href: "/claims", label: "Claims" },
];

const QUICK_ACTIONS = [
  { href: "/providers", label: "Find a Provider", icon: "heart" as const },
  { href: "/claims", label: "Submit a Claim", icon: "claim" as const },
  { href: "/benefits", label: "Check Coverage", icon: "money" as const },
  { href: "/appointments", label: "Book Appointment", icon: "calendar" as const },
];

export default async function DashboardPage() {
  const context = await getWorkspaceContext({ requireUser: false });

  if (!context.user) {
    return renderAnonymousDashboard();
  }

  const employeeProfile = context.employeeProfile;
  const employeeProfileId = employeeProfile?.id ?? null;
  const now = new Date().toISOString();

  const [
    benefitEnrollmentsResult,
    usageClaimsResult,
    appointmentsResult,
    recentClaimsResult,
    coordinatorResult,
  ] = await Promise.all([
    employeeProfileId
      ? context.db
          .from("benefit_enrollments")
          .select(
            "id, benefit_plan_id, status, coverage_level, effective_date, termination_date, member_number, benefit_plans(id, name, plan_type, carrier_name, metadata)",
          )
          .eq("employee_profile_id", employeeProfileId)
          .order("effective_date", { ascending: false })
      : Promise.resolve({ data: [] }),
    employeeProfileId
      ? context.db
          .from("claims")
          .select("benefit_enrollment_id, amount_cents")
          .eq("employee_profile_id", employeeProfileId)
          .in("status", ["submitted", "in_review", "approved", "paid"])
      : Promise.resolve({ data: [] }),
    employeeProfileId
      ? context.db
          .from("appointments")
          .select("id, appointment_type, scheduled_at, status, location, providers(name)")
          .eq("employee_profile_id", employeeProfileId)
          .gte("scheduled_at", now)
          .order("scheduled_at", { ascending: true })
          .limit(4)
      : Promise.resolve({ data: [] }),
    employeeProfileId
      ? context.db
          .from("claims")
          .select("id, claim_number, status, service_date, amount_cents, currency, providers(name)")
          .eq("employee_profile_id", employeeProfileId)
          .order("created_at", { ascending: false })
          .limit(4)
      : Promise.resolve({ data: [] }),
    context.organization
      ? context.db
          .from("memberships")
          .select("id, profiles(full_name)")
          .eq("organization_id", context.organization.id)
          .eq("role", "care_coordinator")
          .eq("status", "active")
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const benefitEnrollments = (benefitEnrollmentsResult.data ?? []) as BenefitEnrollmentRow[];
  const usageClaims = (usageClaimsResult.data ?? []) as ClaimUsageRow[];
  const appointments = (appointmentsResult.data ?? []) as AppointmentRow[];
  const claims = (recentClaimsResult.data ?? []) as ClaimRow[];
  const careNavigator = getCoordinatorName(coordinatorResult.data as CoordinatorRow | null) || "Benefits Navigator";

  const usageByEnrollment = new Map<string, number>();
  usageClaims.forEach((claim) => {
    if (!claim.benefit_enrollment_id) {
      return;
    }

    usageByEnrollment.set(
      claim.benefit_enrollment_id,
      (usageByEnrollment.get(claim.benefit_enrollment_id) ?? 0) + claim.amount_cents,
    );
  });

  const remainingLimits = benefitEnrollments
    .map((enrollment) => {
      const plan = enrollment.benefit_plans;
      if (!plan) {
        return null;
      }

      const limit = getPlanLimit(plan.metadata);
      if (!limit) {
        return null;
      }

      const usageCents = usageByEnrollment.get(enrollment.id) ?? 0;
      const remainingCents = Math.max(limit.amountCents - usageCents, 0);

      return {
        enrollmentId: enrollment.id,
        planName: plan.name,
        limitLabel: limit.label,
        limitAmountCents: limit.amountCents,
        usageCents,
        remainingCents,
      };
    })
    .filter((limit): limit is RemainingLimitRow => Boolean(limit));

  const totalLimitCents = remainingLimits.reduce((sum, limit) => sum + limit.limitAmountCents, 0);
  const totalRemainingCents = remainingLimits.reduce((sum, limit) => sum + limit.remainingCents, 0);
  const hasLimits = remainingLimits.length > 0;
  const upcomingAppointment = appointments[0] ?? null;
  const pendingClaims = claims.filter((claim) => ["draft", "submitted", "in_review"].includes(claim.status));
  const pendingClaimsTotal = pendingClaims.reduce((sum, claim) => sum + claim.amount_cents, 0);
  const hasEmployeeProfile = Boolean(employeeProfile);
  const coverageItems = buildCoverageItems(remainingLimits, benefitEnrollments);

  const summaryCards: SummaryCard[] = [
    {
      label: "Benefit Limit",
      value: hasLimits ? formatCurrencyFromCents(totalLimitCents) : "--",
      hint: hasLimits ? `${formatCurrencyFromCents(totalRemainingCents)} remaining` : "Limits not configured",
      icon: "money",
    },
    {
      label: "Enrolled Plans",
      value: `${benefitEnrollments.length}`,
      hint: hasEmployeeProfile
        ? `${benefitEnrollments.filter((enrollment) => enrollment.status === "active").length} active this year`
        : "Link an employee profile",
      icon: "heart",
    },
    {
      label: "Next Appointment",
      value: upcomingAppointment ? formatMonthDay(upcomingAppointment.scheduled_at) : "--",
      hint: upcomingAppointment ? getJoinedName(upcomingAppointment.providers) || "Provider TBD" : "Nothing scheduled",
      icon: "calendar",
    },
    {
      label: "Pending Claims",
      value: `${pendingClaims.length}`,
      hint: pendingClaims.length ? `${formatCurrencyFromCents(pendingClaimsTotal)} total` : "No open claims",
      icon: "claim",
    },
  ];

  return (
    <div className={styles.page}>
      <DashboardHeader
        portalHref="/admin"
        portalLabel="Employer Portal"
        authenticated
      />

      <main className={styles.main}>
        <section className={styles.hero}>
          <div>
            <h1>Welcome back, {getFirstName(context.profile?.fullName || context.user.email || "there")}</h1>
            <p>
              Here&apos;s your benefits overview
              {context.organization ? ` for ${context.organization.name}` : ""}.
            </p>
          </div>
          <div className={styles.heroMeta}>
            <span className={styles.heroMetaLabel}>Member ID</span>
            <strong>{context.employeeProfile?.employeeNumber || "Not linked"}</strong>
            <span className={styles.heroMetaHint}>
              {context.employeeProfile
                ? humanizeLabel(context.employeeProfile.eligibilityStatus)
                : "Ask your admin to connect your employee profile."}
            </span>
          </div>
        </section>

        <section className={styles.metricsGrid}>
          {summaryCards.map((card) => (
            <SummaryMetricCard key={card.label} card={card} />
          ))}
        </section>

        {!hasEmployeeProfile ? (
          <section className={styles.callout}>
            We could not locate an employee profile for this account yet. Coverage, appointments, and claims will stay in
            preview mode until your benefits admin links one.
          </section>
        ) : null}

        <div className={styles.dashboardGrid}>
          <div className={styles.primaryColumn}>
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Coverage Breakdown</h2>
                  <p>Live limits and enrollment status pulled from your benefits workspace.</p>
                </div>
              </div>

              {coverageItems.length ? (
                <div className={styles.coverageList}>
                  {coverageItems.map((item) => (
                    <div key={item.id} className={styles.coverageItem}>
                      <div className={styles.coverageRow}>
                        <div>
                          <h3>{item.title}</h3>
                          <p>{item.detail}</p>
                        </div>
                        <span className={styles.coverageAmount}>{item.amountLabel}</span>
                      </div>
                      <div className={styles.progressTrack}>
                        <div
                          className={`${styles.progressFill} ${item.accent === "blue" ? styles.progressFillBlue : ""}`.trim()}
                          style={{ width: `${item.progressPercent}%` }}
                        />
                      </div>
                      <p className={styles.coverageFootnote}>{item.footnote}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.emptyState}>
                  {hasEmployeeProfile
                    ? "No tracked coverage limits are available yet."
                    : "Connect an employee profile to surface personalized coverage details."}
                </p>
              )}
            </article>

            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Recent Claims</h2>
                  <p>Your latest submitted and in-progress reimbursement activity.</p>
                </div>
                <Link href="/claims" className={styles.inlineLink}>
                  View All
                  <ArrowRightIcon />
                </Link>
              </div>

              {claims.length ? (
                <div className={styles.claimsList}>
                  {claims.map((claim) => (
                    <div key={claim.id} className={styles.claimRow}>
                      <div>
                        <h3>{getJoinedName(claim.providers) || "Benefits Claim"}</h3>
                        <p>
                          {claim.claim_number} - {formatDate(claim.service_date)}
                        </p>
                      </div>
                      <div className={styles.claimMeta}>
                        <strong>{formatCurrencyFromCents(claim.amount_cents, claim.currency)}</strong>
                        <span className={styles.statusPill}>{humanizeLabel(claim.status)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.emptyState}>
                  {hasEmployeeProfile
                    ? "No claims have been recorded for this profile yet."
                    : "Claims will appear here after your account is linked to an employee record."}
                </p>
              )}
            </article>
          </div>

          <aside className={styles.sideColumn}>
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Quick Actions</h2>
                  <p>Jump into the most common benefits tasks.</p>
                </div>
              </div>

              <div className={styles.quickActions}>
                {QUICK_ACTIONS.map((action) => (
                  <Link key={action.href} href={action.href} className={styles.quickAction}>
                    <span className={styles.quickActionIcon}>
                      <CardIcon type={action.icon} />
                    </span>
                    <span>{action.label}</span>
                  </Link>
                ))}
              </div>
            </article>

            <article className={styles.navigatorCard}>
              <div className={styles.navigatorHeader}>
                <div className={styles.avatar}>{getInitials(careNavigator)}</div>
                <div>
                  <h2>{careNavigator}</h2>
                  <p>Your Care Navigator</p>
                </div>
              </div>
              <p className={styles.navigatorBody}>
                I&apos;m here to help you navigate benefits, appointments, and claim next steps.
              </p>
              <Link href="/appointments" className={styles.navigatorButton}>
                Message Navigator
              </Link>
            </article>

            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Upcoming Care</h2>
                  <p>Next visits already scheduled for you.</p>
                </div>
              </div>

              {appointments.length ? (
                <div className={styles.appointmentList}>
                  {appointments.map((appointment) => (
                    <div key={appointment.id} className={styles.appointmentItem}>
                      <div>
                        <h3>{humanizeLabel(appointment.appointment_type)}</h3>
                        <p>{getJoinedName(appointment.providers) || appointment.location || "Location pending"}</p>
                      </div>
                      <div className={styles.appointmentMeta}>
                        <strong>{formatMonthDay(appointment.scheduled_at)}</strong>
                        <span>{formatTimeOnly(appointment.scheduled_at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.emptyState}>
                  {hasEmployeeProfile
                    ? "No upcoming appointments are on the calendar."
                    : "Appointments will appear here after profile setup."}
                </p>
              )}
            </article>
          </aside>
        </div>
      </main>
    </div>
  );
}

async function renderAnonymousDashboard() {
  const readClient = createDemoReadClient();
  const [{ data: projects }, { data: activity }] = await Promise.all([
    readClient
      .from("projects")
      .select("id, title, status, progress, owner_name, description")
      .eq("is_demo", true)
      .order("updated_at", { ascending: false })
      .limit(4),
    readClient
      .from("project_updates")
      .select("id, event, created_at, project_id, projects!inner(title, is_demo)")
      .eq("projects.is_demo", true)
      .order("created_at", { ascending: false })
      .limit(4),
  ]);

  const projectRows = (projects ?? []) as ProjectRow[];
  const activityRows = (activity ?? []) as ActivityRow[];
  const projectCoverage = projectRows.map((project, index) => ({
    id: project.id,
    title: project.title,
    detail: project.owner_name || humanizeLabel(project.status),
    amountLabel: `${project.progress}% complete`,
    progressPercent: project.progress,
    footnote: project.description || "Seeded showcase record",
    accent: index === projectRows.length - 1 ? "blue" : "pink",
  })) satisfies CoverageItem[];

  const summaryCards: SummaryCard[] = [
    {
      label: "Demo Projects",
      value: `${projectRows.length}`,
      hint: "Seeded records available now",
      icon: "money",
    },
    {
      label: "Recent Updates",
      value: `${activityRows.length}`,
      hint: "Latest seeded activity",
      icon: "heart",
    },
    {
      label: "Next Step",
      value: "Sign In",
      hint: "Unlock personalized benefits data",
      icon: "calendar",
    },
    {
      label: "Protected Routes",
      value: "6",
      hint: "Benefits, claims, admin, and more",
      icon: "claim",
    },
  ];

  return (
    <div className={styles.page}>
      <DashboardHeader portalHref="/?needSignIn=1" portalLabel="Sign In" />

      <main className={styles.main}>
        <section className={styles.hero}>
          <div>
            <h1>Welcome to FertiliCare Pro</h1>
            <p>Browse the demo dashboard, then sign in to unlock your personalized benefits overview.</p>
          </div>
          <div className={styles.heroMeta}>
            <span className={styles.heroMetaLabel}>Preview Mode</span>
            <strong>Guest Viewer</strong>
            <span className={styles.heroMetaHint}>Anonymous access uses demo data only.</span>
          </div>
        </section>

        <section className={styles.metricsGrid}>
          {summaryCards.map((card) => (
            <SummaryMetricCard key={card.label} card={card} />
          ))}
        </section>

        <div className={styles.dashboardGrid}>
          <div className={styles.primaryColumn}>
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Coverage Breakdown</h2>
                  <p>Demo project progress displayed in the same dashboard layout.</p>
                </div>
              </div>

              {projectCoverage.length ? (
                <div className={styles.coverageList}>
                  {projectCoverage.map((item) => (
                    <div key={item.id} className={styles.coverageItem}>
                      <div className={styles.coverageRow}>
                        <div>
                          <h3>{item.title}</h3>
                          <p>{item.detail}</p>
                        </div>
                        <span className={styles.coverageAmount}>{item.amountLabel}</span>
                      </div>
                      <div className={styles.progressTrack}>
                        <div
                          className={`${styles.progressFill} ${item.accent === "blue" ? styles.progressFillBlue : ""}`.trim()}
                          style={{ width: `${item.progressPercent}%` }}
                        />
                      </div>
                      <p className={styles.coverageFootnote}>{item.footnote}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.emptyState}>No demo projects were returned.</p>
              )}
            </article>

            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Recent Activity</h2>
                  <p>Seeded timeline entries visible before sign-in.</p>
                </div>
              </div>

              {activityRows.length ? (
                <div className={styles.claimsList}>
                  {activityRows.map((event) => (
                    <div key={event.id} className={styles.claimRow}>
                      <div>
                        <h3>{getProjectTitle(event.projects) || "Demo project"}</h3>
                        <p>{event.event}</p>
                      </div>
                      <div className={styles.claimMeta}>
                        <strong>{formatShortDateTime(event.created_at)}</strong>
                        <span className={styles.statusPill}>Update</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.emptyState}>No demo activity is available.</p>
              )}
            </article>
          </div>

          <aside className={styles.sideColumn}>
            <article className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2>Quick Actions</h2>
                  <p>Sign in to continue into the full benefits workflow.</p>
                </div>
              </div>

              <div className={styles.quickActions}>
                <Link href="/?needSignIn=1" className={styles.quickAction}>
                  <span className={styles.quickActionIcon}>
                    <CardIcon type="heart" />
                  </span>
                  <span>Sign In to Continue</span>
                </Link>
                <Link href="/providers" className={styles.quickAction}>
                  <span className={styles.quickActionIcon}>
                    <CardIcon type="claim" />
                  </span>
                  <span>Preview Provider Route</span>
                </Link>
                <Link href="/benefits" className={styles.quickAction}>
                  <span className={styles.quickActionIcon}>
                    <CardIcon type="money" />
                  </span>
                  <span>Preview Benefits Route</span>
                </Link>
                <Link href="/admin" className={styles.quickAction}>
                  <span className={styles.quickActionIcon}>
                    <CardIcon type="calendar" />
                  </span>
                  <span>Review Admin Flow</span>
                </Link>
              </div>
            </article>

            <article className={styles.navigatorCard}>
              <div className={styles.navigatorHeader}>
                <div className={styles.avatar}>GV</div>
                <div>
                  <h2>Guided Preview</h2>
                  <p>Demo Workspace</p>
                </div>
              </div>
              <p className={styles.navigatorBody}>
                Sign in with a seeded account to see personalized claims, appointments, and benefit limits in this layout.
              </p>
              <Link href="/?needSignIn=1" className={styles.navigatorButton}>
                Open Sign In
              </Link>
            </article>
          </aside>
        </div>
      </main>
    </div>
  );
}

function DashboardHeader({
  portalHref,
  portalLabel,
  authenticated = false,
}: {
  portalHref: string;
  portalLabel: string;
  authenticated?: boolean;
}) {
  return (
    <header className={styles.topbar}>
      <div className={styles.topbarInner}>
        <div className={styles.brand}>
          <div className={styles.brandIcon}>F</div>
          <span>FertiliCare Pro</span>
        </div>

        <nav className={styles.nav} aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.navLink} ${item.href === "/dashboard" ? styles.navLinkActive : ""}`.trim()}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className={styles.headerActions}>
          <Link href={portalHref} className={styles.portalButton}>
            {portalLabel}
          </Link>
          {authenticated ? (
            <form action="/api/auth/signout" method="post">
              <button type="submit" className={styles.signOutButton}>
                Sign Out
              </button>
            </form>
          ) : null}
        </div>
      </div>
    </header>
  );
}

function SummaryMetricCard({ card }: { card: SummaryCard }) {
  return (
    <article className={styles.metricCard}>
      <div className={styles.metricIcon}>
        <CardIcon type={card.icon} />
      </div>
      <div className={styles.metricText}>
        <span className={styles.metricLabel}>{card.label}</span>
        <strong className={styles.metricValue}>{card.value}</strong>
        <span className={styles.metricHint}>{card.hint}</span>
      </div>
    </article>
  );
}

function CardIcon({ type }: { type: SummaryCard["icon"] }) {
  if (type === "money") {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M10 3v14M13.5 6.2C13.5 4.98 12.16 4 10.5 4S7.5 4.98 7.5 6.2s1.34 2.2 3 2.2 3 1 3 2.2-1.34 2.2-3 2.2-3-1-3-2.2" />
      </svg>
    );
  }

  if (type === "calendar") {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M6 2.5v3M14 2.5v3M3.5 7h13M5 4.5h10a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 15 16H5a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 5 4.5Z" />
      </svg>
    );
  }

  if (type === "claim") {
    return (
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M6 3.5h5l3 3v10H6A1.5 1.5 0 0 1 4.5 15V5A1.5 1.5 0 0 1 6 3.5Zm5 0v3h3M7 10h6M7 13h4" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="m10 16-4.82-4.53a3.45 3.45 0 0 1 4.87-4.88L10 7.63l.95-1.04a3.45 3.45 0 1 1 4.87 4.88L10 16Z" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

function createDemoReadClient() {
  const { url, anonKey } = getSupabaseConfig();

  return createClient<Database>(url, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function buildCoverageItems(remainingLimits: RemainingLimitRow[], benefitEnrollments: BenefitEnrollmentRow[]) {
  if (remainingLimits.length) {
    return remainingLimits.slice(0, 4).map((limit, index) => ({
      id: limit.enrollmentId,
      title: limit.planName,
      detail: limit.limitLabel,
      amountLabel: `${formatCurrencyFromCents(limit.usageCents)} / ${formatCurrencyFromCents(limit.limitAmountCents)}`,
      progressPercent: limit.limitAmountCents ? (limit.usageCents / limit.limitAmountCents) * 100 : 0,
      footnote: `${formatCurrencyFromCents(limit.remainingCents)} remaining`,
      accent: index === remainingLimits.length - 1 ? "blue" : "pink",
    })) satisfies CoverageItem[];
  }

  return benefitEnrollments.slice(0, 4).map((enrollment, index) => ({
    id: enrollment.id,
    title: enrollment.benefit_plans?.name ?? "Benefit plan",
    detail: `${enrollment.benefit_plans?.carrier_name ?? "Carrier pending"} - ${humanizeLabel(enrollment.coverage_level)}`,
    amountLabel: humanizeLabel(enrollment.status),
    progressPercent: enrollment.status === "active" ? 100 : 50,
    footnote: `Effective ${formatDate(enrollment.effective_date)}`,
    accent: index === benefitEnrollments.length - 1 ? "blue" : "pink",
  })) satisfies CoverageItem[];
}

function getProjectTitle(projects: ActivityRow["projects"]) {
  if (!projects) {
    return null;
  }

  return Array.isArray(projects) ? projects[0]?.title ?? null : projects.title;
}

function getJoinedName(value: { name: string } | { name: string }[] | null | undefined) {
  if (!value) {
    return null;
  }

  return Array.isArray(value) ? value[0]?.name ?? null : value.name;
}

function getCoordinatorName(row: CoordinatorRow | null) {
  if (!row?.profiles) {
    return null;
  }

  return Array.isArray(row.profiles) ? row.profiles[0]?.full_name ?? null : row.profiles.full_name;
}

function getFirstName(value: string) {
  const [first] = value.trim().split(/\s+/);
  return first || value;
}

function getInitials(value: string) {
  return value
    .split(/\s+/)
    .slice(0, 2)
    .map((segment) => segment[0]?.toUpperCase() ?? "")
    .join("");
}

function formatMonthDay(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

function formatTimeOnly(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatShortDateTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function humanizeLabel(value: string | null | undefined) {
  if (!value) {
    return "Not set";
  }

  return value
    .split(/[_\s]+/)
    .map((segment) => (segment.length ? segment[0].toUpperCase() + segment.slice(1).toLowerCase() : segment))
    .join(" ");
}

function getPlanLimit(metadata: Json | null | undefined): PlanLimit | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return null;
  }

  const record = metadata as { [key: string]: Json | undefined };

  const candidates = [
    { key: "oop_max", label: "Out-of-pocket max" },
    { key: "annual_max", label: "Annual maximum" },
    { key: "deductible_individual", label: "Deductible" },
  ];

  for (const candidate of candidates) {
    const value = record[candidate.key];

    if (typeof value === "number") {
      return {
        amountCents: Math.round(value * 100),
        label: candidate.label,
      };
    }
  }

  return null;
}
