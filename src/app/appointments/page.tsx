import { WorkspaceShell } from "@/components/workspace-shell";
import pageStyles from "@/components/workspace-page.module.css";
import { requestAppointmentAction } from "./actions";
import { formatDateTime, getWorkspaceContext } from "@/lib/mvp/workspace";

type ProviderOption = {
  id: string;
  name: string;
};

type AppointmentRow = {
  id: string;
  appointment_type: string;
  scheduled_at: string;
  ends_at: string | null;
  status: string;
  location: string | null;
  providers?: { name: string } | { name: string }[] | null;
};

export default async function AppointmentsPage() {
  const context = await getWorkspaceContext({ requireUser: true });
  const organization = context.organization;

  const [appointmentsResult, providersResult] = await Promise.all([
    context.db
      .from("appointments")
      .select("id, appointment_type, scheduled_at, ends_at, status, location, providers(name)")
      .order("scheduled_at", { ascending: true })
      .limit(10),
    organization
      ? context.db
          .from("providers")
          .select("id, name")
          .eq("organization_id", organization.id)
          .order("name", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  const appointments = (appointmentsResult.data ?? []) as AppointmentRow[];
  const providers = (providersResult.data ?? []) as ProviderOption[];

  return (
    <WorkspaceShell
      currentPath="/appointments"
      title="Appointments"
      description="Scheduling route scaffold using server-side reads and an appointment request Server Action."
      userLabel={context.profile?.fullName || context.user?.email || context.user?.id || "Unknown"}
      organizationLabel={context.organization?.name || "No active organization"}
      roleLabel={context.membership?.role || "Authenticated"}
    >
      <div className={pageStyles.stack}>
        <section className={pageStyles.metrics}>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Scheduled</span>
            <strong className={pageStyles.metricValue}>{appointments.length}</strong>
            <span className={pageStyles.metricHint}>Visible upcoming and historical appointments</span>
          </article>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Providers available</span>
            <strong className={pageStyles.metricValue}>{providers.length}</strong>
            <span className={pageStyles.metricHint}>Options for new bookings</span>
          </article>
          <article className={pageStyles.metricCard}>
            <span className={pageStyles.metricLabel}>Employee profile</span>
            <strong className={pageStyles.metricValue}>{context.employeeProfile ? "Ready" : "Missing"}</strong>
            <span className={pageStyles.metricHint}>Required for claim and appointment inserts</span>
          </article>
        </section>

        {!context.employeeProfile ? (
          <section className={pageStyles.callout}>
            The route is scaffolded, but this user does not yet have an employee profile. Add one through the admin workflow before testing appointment creation.
          </section>
        ) : null}

        <section className={pageStyles.twoColumn}>
          <article className={pageStyles.panel}>
            <div className={pageStyles.panelHeader}>
              <h3>Appointment queue</h3>
              <p>RLS-visible rows from `appointments`.</p>
            </div>
            {appointments.length ? (
              <ul className={pageStyles.list}>
                {appointments.map((appointment) => (
                  <li key={appointment.id} className={pageStyles.listItem}>
                    <p className={pageStyles.listTitle}>{appointment.appointment_type}</p>
                    <p className={pageStyles.listMeta}>
                      {getProviderName(appointment.providers) || "Provider TBD"} · {formatDateTime(appointment.scheduled_at)}
                    </p>
                    <div className={pageStyles.pillRow}>
                      <span className={pageStyles.pill}>{appointment.status}</span>
                      <span className={pageStyles.pill}>{appointment.location || "Location pending"}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={pageStyles.empty}>No appointments are visible yet.</p>
            )}
          </article>

          <article className={pageStyles.panel}>
            <div className={pageStyles.panelHeader}>
              <h3>Request appointment</h3>
              <p>Server Action inserts a pending row into `appointments`.</p>
            </div>
            <form action={requestAppointmentAction} className={pageStyles.form}>
              <div className={pageStyles.field}>
                <label htmlFor="appointment_type">Appointment type</label>
                <input id="appointment_type" name="appointment_type" className={pageStyles.input} placeholder="Initial consult" required />
              </div>
              <div className={pageStyles.field}>
                <label htmlFor="provider_id">Provider</label>
                <select id="provider_id" name="provider_id" className={pageStyles.select} required defaultValue="">
                  <option value="" disabled>
                    Select provider
                  </option>
                  {providers.map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {provider.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className={pageStyles.fieldGrid}>
                <div className={pageStyles.field}>
                  <label htmlFor="scheduled_at">Start time</label>
                  <input id="scheduled_at" name="scheduled_at" type="datetime-local" className={pageStyles.input} required />
                </div>
                <div className={pageStyles.field}>
                  <label htmlFor="ends_at">End time</label>
                  <input id="ends_at" name="ends_at" type="datetime-local" className={pageStyles.input} />
                </div>
              </div>
              <div className={pageStyles.field}>
                <label htmlFor="location">Location</label>
                <input id="location" name="location" className={pageStyles.input} placeholder="Clinic A / Telehealth" />
              </div>
              <div className={pageStyles.field}>
                <label htmlFor="notes">Notes</label>
                <textarea id="notes" name="notes" className={pageStyles.textarea} />
              </div>
              <button type="submit" className={pageStyles.button} disabled={!context.employeeProfile || !providers.length}>
                Request appointment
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





