import Link from "next/link";
import styles from "./workspace-shell.module.css";

type WorkspaceShellProps = {
  currentPath: string;
  title: string;
  description: string;
  userLabel: string;
  organizationLabel: string;
  roleLabel: string;
  children: React.ReactNode;
  anonymous?: boolean;
};

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", hint: "Workspace summary" },
  { href: "/benefits", label: "Benefits", hint: "Plans and enrollments" },
  { href: "/providers", label: "Providers", hint: "Network and directory" },
  { href: "/appointments", label: "Appointments", hint: "Scheduling pipeline" },
  { href: "/claims", label: "Claims", hint: "Submission and review" },
  { href: "/documents", label: "Documents", hint: "Claim attachments" },
  { href: "/admin", label: "Admin", hint: "Organizations and access" },
];

export function WorkspaceShell({
  currentPath,
  title,
  description,
  userLabel,
  organizationLabel,
  roleLabel,
  children,
  anonymous = false,
}: WorkspaceShellProps) {
  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <span className={styles.eyebrow}>Hackathon MVP</span>
          <h1>Benefits Workspace</h1>
          <p>Server-rendered routes with Server Actions wired around the Supabase schema in this repo.</p>
        </div>

        <nav className={styles.nav} aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.navLink} ${currentPath === item.href ? styles.navActive : ""}`.trim()}
            >
              <span className={styles.navLabel}>{item.label}</span>
              <span className={styles.navHint}>{item.hint}</span>
            </Link>
          ))}
        </nav>

        <div className={styles.metaCard}>
          <span className={styles.metaLabel}>Viewer</span>
          <span className={styles.metaValue}>{userLabel}</span>
          <span className={styles.metaLabel}>Organization</span>
          <span className={styles.metaValue}>{organizationLabel}</span>
          <span className={styles.metaLabel}>Access</span>
          <span className={styles.metaValue}>{roleLabel}</span>
        </div>
      </aside>

      <main className={styles.content}>
        <header className={styles.header}>
          <div className={styles.heading}>
            <span className={styles.eyebrow}>{anonymous ? "Demo mode" : "App router scaffold"}</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>

          <div className={styles.headerActions}>
            <span className={styles.badge}>{anonymous ? "Anonymous preview" : "Server Components"}</span>
            {anonymous ? (
              <Link href="/" className={styles.authButton}>
                Sign In
              </Link>
            ) : (
              <form action="/api/auth/signout" method="post">
                <button type="submit" className={styles.authButton}>
                  Sign Out
                </button>
              </form>
            )}
          </div>
        </header>

        <div className={styles.body}>{children}</div>
      </main>
    </div>
  );
}
