type SupabaseConfig = {
  url: string;
  anonKey: string;
};

function readRequiredEnv(name: "NEXT_PUBLIC_SUPABASE_URL" | "NEXT_PUBLIC_SUPABASE_ANON_KEY") {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} must be set.`);
  }

  return value;
}

function validateSupabaseUrl(url: string) {
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is invalid. Check .env.local for extra spaces or a malformed URL.",
    );
  }

  // Catch the common cloud-host typo `.supabase.coi`, which otherwise looks like a valid URL.
  if (parsedUrl.hostname.endsWith(".supabase.coi")) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL is invalid. Replace `.supabase.coi` with `.supabase.co` in .env.local.",
    );
  }
}

function readSupabaseEnv() {
  const url = readRequiredEnv("NEXT_PUBLIC_SUPABASE_URL");
  const anonKey = readRequiredEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  validateSupabaseUrl(url);

  return { url, anonKey } satisfies SupabaseConfig;
}

export function getSupabaseConfig() {
  return readSupabaseEnv();
}
