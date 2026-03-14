import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type AuthMode = "login" | "signup";

type EmailPasswordRequest = {
  email?: string;
  password?: string;
  mode?: AuthMode;
};

function getDefaultErrorMessage(mode: AuthMode) {
  return mode === "login"
    ? "Unable to sign in right now. Please try again."
    : "Unable to create your account right now. Please try again.";
}

function getActionableErrorMessage(mode: AuthMode, error: unknown) {
  const message = error instanceof Error && error.message ? error.message : "";

  if (message.includes("NEXT_PUBLIC_SUPABASE_")) {
    return message;
  }

  if (message.toLowerCase().includes("fetch failed")) {
    return "Supabase could not be reached. Check NEXT_PUBLIC_SUPABASE_URL in .env.local and confirm the Supabase project is available.";
  }

  return getDefaultErrorMessage(mode);
}

function isAuthMode(value: unknown): value is AuthMode {
  return value === "login" || value === "signup";
}

export async function POST(request: Request) {
  let payload: EmailPasswordRequest;

  try {
    payload = (await request.json()) as EmailPasswordRequest;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email = payload.email?.trim().toLowerCase() ?? "";
  const password = payload.password ?? "";
  const mode = isAuthMode(payload.mode) ? payload.mode : null;

  if (!mode) {
    return NextResponse.json({ error: "Invalid auth mode." }, { status: 400 });
  }

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Provide a valid email address." }, { status: 400 });
  }

  if (!password) {
    return NextResponse.json({ error: "Enter your password." }, { status: 400 });
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      requiresEmailConfirmation: mode === "signup" && !data.session,
    });
  } catch (error) {
    const message = getActionableErrorMessage(mode, error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
