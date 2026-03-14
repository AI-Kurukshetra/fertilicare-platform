import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/types/database";

export type ProviderRow = {
  id: string;
  name: string;
  provider_type: string;
  specialty: string | null;
  city: string | null;
  state: string | null;
  phone: string | null;
  email: string | null;
  accepting_new_patients: boolean;
  metadata: Json;
  rating: number | null;
};

export type ProviderOption = {
  id: string;
  name: string;
};

export type AppointmentRow = {
  id: string;
  appointment_type: string;
  scheduled_at: string;
  ends_at: string | null;
  status: string;
  location: string | null;
  providers?: { name: string } | { name: string }[] | null;
};

export type ClaimRow = {
  id: string;
  claim_number: string;
  status: string;
  service_date: string;
  amount_cents: number;
  currency: string;
  providers?: { name: string } | { name: string }[] | null;
};

type QueryClient = SupabaseClient<Database>;

export async function fetchProviders(client: QueryClient, organizationId?: string) {
  if (!organizationId) {
    return [];
  }

  const { data } = await client
    .from("providers")
    .select("id, name, provider_type, specialty, city, state, phone, email, accepting_new_patients, metadata")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false });

  const rows = (data ?? []) as Omit<ProviderRow, "rating">[];
  return rows.map((row) => ({
    ...row,
    rating: parseProviderRating(row.metadata),
  }));
}

export async function fetchProviderOptions(client: QueryClient, organizationId?: string) {
  if (!organizationId) {
    return [];
  }

  const { data } = await client
    .from("providers")
    .select("id, name")
    .eq("organization_id", organizationId)
    .order("name", { ascending: true });

  return (data ?? []) as ProviderOption[];
}

type FetchListOptions = {
  limit?: number;
  ascending?: boolean;
};

export async function fetchAppointments(client: QueryClient, options?: FetchListOptions) {
  const limit = options?.limit ?? 10;
  const ascending = options?.ascending ?? true;

  const { data } = await client
    .from("appointments")
    .select("id, appointment_type, scheduled_at, ends_at, status, location, providers(name)")
    .order("scheduled_at", { ascending })
    .limit(limit);

  return (data ?? []) as AppointmentRow[];
}

export async function fetchClaims(client: QueryClient, options?: FetchListOptions) {
  const limit = options?.limit ?? 10;
  const ascending = options?.ascending ?? false;

  const { data } = await client
    .from("claims")
    .select("id, claim_number, status, service_date, amount_cents, currency, providers(name)")
    .order("created_at", { ascending })
    .limit(limit);

  return (data ?? []) as ClaimRow[];
}

function parseProviderRating(metadata: Json | null): number | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return null;
  }

  const rating = (metadata as Record<string, unknown>)["rating"];

  if (typeof rating === "number") {
    return Number.isFinite(rating) ? rating : null;
  }

  if (typeof rating === "string") {
    const parsed = Number.parseFloat(rating);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}
