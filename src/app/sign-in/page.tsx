import Link from "next/link";
import EmailPasswordForm from "@/components/auth/email-password-form";
import styles from "../page.module.css";

export default async function SignInPage({
  searchParams,
}: {
  searchParams?: Promise<{ needSignIn?: string } | undefined> | { needSignIn?: string } | undefined;
}) {
  const resolvedSearchParams = await searchParams;
  const needSignIn = resolvedSearchParams?.needSignIn;

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <span className={styles.badge}>Account Access</span>
        <h1>Sign in to continue to your workspace</h1>
        <p>
          Use the existing email and password flow to open the dashboard, or create a new account and
          continue once it is ready.
        </p>
        <p className={styles.subtle}>
          This route reuses the shared auth component so sign-in and sign-up behavior stays aligned across
          the app.
        </p>
        <div className={styles.ctaRow}>
          <Link href="/" className={styles.secondaryButton}>
            Back Home
          </Link>
          <Link href="/dashboard" className={styles.primaryButton}>
            Open Dashboard
          </Link>
        </div>
      </section>
      <section className={styles.card}>
        <h2>Sign in</h2>
        {needSignIn ? (
          <p className={styles.status}>Sign in required to open dashboard.</p>
        ) : null}
        <EmailPasswordForm />
      </section>
    </main>
  );
}
