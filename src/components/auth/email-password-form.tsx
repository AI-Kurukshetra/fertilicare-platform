"use client";

import { FormEvent, useState } from "react";
import styles from "@/components/auth/auth-form.module.css";

function getDefaultMessage(mode: "login" | "signup") {
  return mode === "login"
    ? "Enter your email and password to open the dashboard."
    : "Create an email/password account, then continue to the dashboard.";
}

export default function EmailPasswordForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(getDefaultMessage("login"));
  const [error, setError] = useState("");

  const toggleMode = () => {
    setMode((current) => {
      const nextMode = current === "login" ? "signup" : "login";
      setMessage(getDefaultMessage(nextMode));
      return nextMode;
    });
    setError("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Provide a valid email address.");
      return;
    }

    if (!password) {
      setError("Enter your password.");
      return;
    }

    setLoading(true);
    const isLogin = mode === "login";
    setMessage(isLogin ? "Signing in..." : "Creating account...");

    try {
      const response = await fetch("/api/auth/email-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: trimmedEmail,
          password,
          mode,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { error?: string; requiresEmailConfirmation?: boolean }
        | null;

      if (!response.ok) {
        throw new Error(payload?.error || "Authentication failed.");
      }

      setLoading(false);

      if (isLogin || !payload?.requiresEmailConfirmation) {
        setMessage(isLogin ? "Signed in. Redirecting..." : "Account created. Redirecting...");
        window.location.assign("/dashboard");
        return;
      }

      setPassword("");
      setMessage("Account created. Check your email for confirmation before signing in.");
      setMode("login");
    } catch (submitError) {
      const message =
        submitError instanceof Error && submitError.message
          ? submitError.message
          : "Unable to reach the authentication service. Check your Supabase configuration and try again.";

      setLoading(false);
      setError(message);
      setMessage(getDefaultMessage(mode));
    }
  };

  const submitLabel = mode === "login" ? "Sign in" : "Create account";
  const toggleLabel = mode === "login" ? "Switch to sign up" : "Back to sign in";

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <div className={styles.section}>
        <label htmlFor="email" className={styles.label}>
          Email
        </label>
        <input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={styles.input}
          disabled={loading}
          required
        />
        <label htmlFor="password" className={styles.label}>
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={styles.input}
          disabled={loading}
          required
        />
        <button type="submit" className={styles.submitButton} disabled={loading}>
          {loading ? (mode === "login" ? "Signing in..." : "Creating account...") : submitLabel}
        </button>
        <button type="button" className={styles.ghostButton} onClick={toggleMode} disabled={loading}>
          {toggleLabel}
        </button>
      </div>
      <p className={styles.status}>{message}</p>
      {error && <p className={styles.error}>{error}</p>}
    </form>
  );
}
