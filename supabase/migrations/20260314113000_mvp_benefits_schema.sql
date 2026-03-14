do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'app_role'
      and n.nspname = 'public'
  ) then
    create type public.app_role as enum ('employee', 'employer_admin', 'care_coordinator');
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'membership_status'
      and n.nspname = 'public'
  ) then
    create type public.membership_status as enum ('active', 'invited', 'suspended');
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'benefit_plan_status'
      and n.nspname = 'public'
  ) then
    create type public.benefit_plan_status as enum ('draft', 'active', 'retired');
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'enrollment_status'
      and n.nspname = 'public'
  ) then
    create type public.enrollment_status as enum ('pending', 'active', 'terminated');
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'appointment_status'
      and n.nspname = 'public'
  ) then
    create type public.appointment_status as enum ('scheduled', 'completed', 'cancelled', 'no_show');
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'claim_status'
      and n.nspname = 'public'
  ) then
    create type public.claim_status as enum ('draft', 'submitted', 'in_review', 'approved', 'denied', 'paid');
  end if;
end
$$;

alter table public.profiles
  add column if not exists phone text,
  add column if not exists avatar_url text;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint organizations_slug_lowercase check (slug = lower(slug))
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null,
  status public.membership_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (organization_id, profile_id)
);

create table if not exists public.employee_profiles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  employee_number text not null,
  date_of_birth date,
  phone text,
  department text,
  job_title text,
  hire_date date,
  eligibility_status text not null default 'eligible',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (organization_id, profile_id),
  unique (organization_id, employee_number)
);

create table if not exists public.providers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  provider_type text not null,
  specialty text,
  email text,
  phone text,
  city text,
  state text,
  accepting_new_patients boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.benefit_plans (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  plan_code text,
  plan_type text not null,
  carrier_name text not null,
  status public.benefit_plan_status not null default 'draft',
  coverage_start_date date not null,
  coverage_end_date date,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint benefit_plans_coverage_window check (
    coverage_end_date is null or coverage_end_date >= coverage_start_date
  )
);

create table if not exists public.benefit_enrollments (
  id uuid primary key default gen_random_uuid(),
  benefit_plan_id uuid not null references public.benefit_plans(id) on delete cascade,
  employee_profile_id uuid not null references public.employee_profiles(id) on delete cascade,
  status public.enrollment_status not null default 'pending',
  coverage_level text not null default 'employee_only',
  effective_date date not null,
  termination_date date,
  member_number text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (benefit_plan_id, employee_profile_id),
  constraint benefit_enrollments_effective_window check (
    termination_date is null or termination_date >= effective_date
  )
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  employee_profile_id uuid not null references public.employee_profiles(id) on delete cascade,
  provider_id uuid not null references public.providers(id) on delete restrict,
  care_coordinator_membership_id uuid references public.memberships(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  appointment_type text not null,
  scheduled_at timestamptz not null,
  ends_at timestamptz,
  status public.appointment_status not null default 'scheduled',
  location text,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint appointments_time_window check (
    ends_at is null or ends_at >= scheduled_at
  )
);

create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  employee_profile_id uuid not null references public.employee_profiles(id) on delete cascade,
  benefit_enrollment_id uuid references public.benefit_enrollments(id) on delete set null,
  provider_id uuid references public.providers(id) on delete set null,
  appointment_id uuid references public.appointments(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  claim_number text not null unique,
  status public.claim_status not null default 'draft',
  service_date date not null,
  submitted_at timestamptz,
  amount_cents integer not null check (amount_cents >= 0),
  approved_amount_cents integer not null default 0 check (approved_amount_cents >= 0),
  currency text not null default 'USD' check (char_length(currency) = 3),
  diagnosis_code text,
  procedure_code text,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint claims_approved_amount_lte_total check (approved_amount_cents <= amount_cents)
);

create table if not exists public.claim_documents (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.claims(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  document_type text not null,
  file_name text not null,
  storage_path text not null,
  mime_type text,
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  unique (claim_id, storage_path)
);

create unique index if not exists benefit_plans_org_plan_code_key
  on public.benefit_plans (organization_id, plan_code)
  where plan_code is not null;

create index if not exists organizations_created_by_idx
  on public.organizations (created_by);

create index if not exists memberships_profile_idx
  on public.memberships (profile_id);

create index if not exists memberships_org_role_idx
  on public.memberships (organization_id, role)
  where status = 'active';

create index if not exists employee_profiles_profile_idx
  on public.employee_profiles (profile_id);

create index if not exists employee_profiles_org_idx
  on public.employee_profiles (organization_id);

create index if not exists providers_org_specialty_idx
  on public.providers (organization_id, specialty);

create index if not exists benefit_plans_org_status_idx
  on public.benefit_plans (organization_id, status);

create index if not exists benefit_enrollments_employee_status_idx
  on public.benefit_enrollments (employee_profile_id, status);

create index if not exists benefit_enrollments_plan_idx
  on public.benefit_enrollments (benefit_plan_id);

create index if not exists appointments_employee_scheduled_idx
  on public.appointments (employee_profile_id, scheduled_at desc);

create index if not exists appointments_provider_scheduled_idx
  on public.appointments (provider_id, scheduled_at desc);

create index if not exists claims_employee_status_idx
  on public.claims (employee_profile_id, status);

create index if not exists claims_enrollment_idx
  on public.claims (benefit_enrollment_id);

create index if not exists claims_service_date_idx
  on public.claims (service_date desc);

create index if not exists claim_documents_claim_idx
  on public.claim_documents (claim_id);

create or replace function public.has_active_org_role(
  target_org_id uuid,
  allowed_roles public.app_role[] default null
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.memberships membership
    where membership.organization_id = target_org_id
      and membership.profile_id = auth.uid()
      and membership.status = 'active'
      and (
        allowed_roles is null
        or membership.role = any(allowed_roles)
      )
  );
$$;

create or replace function public.can_access_profile(
  target_profile_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    target_profile_id = auth.uid()
    or exists (
      select 1
      from public.memberships actor_membership
      join public.memberships target_membership
        on target_membership.organization_id = actor_membership.organization_id
      where actor_membership.profile_id = auth.uid()
        and actor_membership.status = 'active'
        and actor_membership.role in ('employer_admin', 'care_coordinator')
        and target_membership.profile_id = target_profile_id
        and target_membership.status = 'active'
    );
$$;

create or replace function public.can_access_employee_profile(
  target_employee_profile_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.employee_profiles employee_profile
    where employee_profile.id = target_employee_profile_id
      and (
        employee_profile.profile_id = auth.uid()
        or public.has_active_org_role(
          employee_profile.organization_id,
          array['employer_admin', 'care_coordinator']::public.app_role[]
        )
      )
  );
$$;

create or replace function public.can_access_benefit_enrollment(
  target_enrollment_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.benefit_enrollments enrollment
    join public.employee_profiles employee_profile
      on employee_profile.id = enrollment.employee_profile_id
    where enrollment.id = target_enrollment_id
      and (
        employee_profile.profile_id = auth.uid()
        or public.has_active_org_role(
          employee_profile.organization_id,
          array['employer_admin', 'care_coordinator']::public.app_role[]
        )
      )
  );
$$;

create or replace function public.can_access_appointment(
  target_appointment_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.appointments appointment
    join public.employee_profiles employee_profile
      on employee_profile.id = appointment.employee_profile_id
    where appointment.id = target_appointment_id
      and (
        employee_profile.profile_id = auth.uid()
        or public.has_active_org_role(
          employee_profile.organization_id,
          array['employer_admin', 'care_coordinator']::public.app_role[]
        )
      )
  );
$$;

create or replace function public.can_access_claim(
  target_claim_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.claims claim
    join public.employee_profiles employee_profile
      on employee_profile.id = claim.employee_profile_id
    where claim.id = target_claim_id
      and (
        employee_profile.profile_id = auth.uid()
        or public.has_active_org_role(
          employee_profile.organization_id,
          array['employer_admin', 'care_coordinator']::public.app_role[]
        )
      )
  );
$$;

create or replace function public.can_support_claim(
  target_claim_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.claims claim
    join public.employee_profiles employee_profile
      on employee_profile.id = claim.employee_profile_id
    where claim.id = target_claim_id
      and public.has_active_org_role(
        employee_profile.organization_id,
        array['employer_admin', 'care_coordinator']::public.app_role[]
      )
  );
$$;

drop policy if exists "profiles select authenticated" on public.profiles;
drop policy if exists "profiles upsert own" on public.profiles;

alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.employee_profiles enable row level security;
alter table public.providers enable row level security;
alter table public.benefit_plans enable row level security;
alter table public.benefit_enrollments enable row level security;
alter table public.appointments enable row level security;
alter table public.claims enable row level security;
alter table public.claim_documents enable row level security;

create policy "profiles select own or organization support"
on public.profiles
for select
to authenticated
using (public.can_access_profile(id));

create policy "profiles insert own"
on public.profiles
for insert
to authenticated
with check (id = auth.uid());

create policy "profiles update own"
on public.profiles
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "organizations select for members"
on public.organizations
for select
to authenticated
using (public.has_active_org_role(id));

create policy "organizations insert for authenticated creators"
on public.organizations
for insert
to authenticated
with check (created_by = auth.uid());

create policy "organizations update for employer admins"
on public.organizations
for update
to authenticated
using (
  public.has_active_org_role(id, array['employer_admin']::public.app_role[])
)
with check (
  public.has_active_org_role(id, array['employer_admin']::public.app_role[])
);

create policy "memberships select own or organization support"
on public.memberships
for select
to authenticated
using (
  profile_id = auth.uid()
  or public.has_active_org_role(
    organization_id,
    array['employer_admin', 'care_coordinator']::public.app_role[]
  )
);

create policy "memberships insert for organization creators and admins"
on public.memberships
for insert
to authenticated
with check (
  exists (
    select 1
    from public.organizations organization
    where organization.id = organization_id
      and organization.created_by = auth.uid()
  )
  or public.has_active_org_role(
    organization_id,
    array['employer_admin']::public.app_role[]
  )
);

create policy "memberships update for employer admins"
on public.memberships
for update
to authenticated
using (
  public.has_active_org_role(
    organization_id,
    array['employer_admin']::public.app_role[]
  )
)
with check (
  public.has_active_org_role(
    organization_id,
    array['employer_admin']::public.app_role[]
  )
);

create policy "memberships delete for employer admins"
on public.memberships
for delete
to authenticated
using (
  public.has_active_org_role(
    organization_id,
    array['employer_admin']::public.app_role[]
  )
);

create policy "employee_profiles select own or organization support"
on public.employee_profiles
for select
to authenticated
using (public.can_access_employee_profile(id));

create policy "employee_profiles insert for admins and coordinators"
on public.employee_profiles
for insert
to authenticated
with check (
  public.has_active_org_role(
    organization_id,
    array['employer_admin', 'care_coordinator']::public.app_role[]
  )
);

create policy "employee_profiles update for admins and coordinators"
on public.employee_profiles
for update
to authenticated
using (
  public.has_active_org_role(
    organization_id,
    array['employer_admin', 'care_coordinator']::public.app_role[]
  )
)
with check (
  public.has_active_org_role(
    organization_id,
    array['employer_admin', 'care_coordinator']::public.app_role[]
  )
);

create policy "providers select for organization members"
on public.providers
for select
to authenticated
using (public.has_active_org_role(organization_id));

create policy "providers write for admins and coordinators"
on public.providers
for insert
to authenticated
with check (
  public.has_active_org_role(
    organization_id,
    array['employer_admin', 'care_coordinator']::public.app_role[]
  )
);

create policy "providers update for admins and coordinators"
on public.providers
for update
to authenticated
using (
  public.has_active_org_role(
    organization_id,
    array['employer_admin', 'care_coordinator']::public.app_role[]
  )
)
with check (
  public.has_active_org_role(
    organization_id,
    array['employer_admin', 'care_coordinator']::public.app_role[]
  )
);

create policy "benefit_plans select for organization members"
on public.benefit_plans
for select
to authenticated
using (public.has_active_org_role(organization_id));

create policy "benefit_plans write for employer admins"
on public.benefit_plans
for insert
to authenticated
with check (
  public.has_active_org_role(
    organization_id,
    array['employer_admin']::public.app_role[]
  )
);

create policy "benefit_plans update for employer admins"
on public.benefit_plans
for update
to authenticated
using (
  public.has_active_org_role(
    organization_id,
    array['employer_admin']::public.app_role[]
  )
)
with check (
  public.has_active_org_role(
    organization_id,
    array['employer_admin']::public.app_role[]
  )
);

create policy "benefit_enrollments select own or organization support"
on public.benefit_enrollments
for select
to authenticated
using (public.can_access_benefit_enrollment(id));

create policy "benefit_enrollments write for employer admins"
on public.benefit_enrollments
for insert
to authenticated
with check (
  exists (
    select 1
    from public.employee_profiles employee_profile
    where employee_profile.id = employee_profile_id
      and public.has_active_org_role(
        employee_profile.organization_id,
        array['employer_admin']::public.app_role[]
      )
  )
);

create policy "benefit_enrollments update for employer admins"
on public.benefit_enrollments
for update
to authenticated
using (
  exists (
    select 1
    from public.employee_profiles employee_profile
    where employee_profile.id = employee_profile_id
      and public.has_active_org_role(
        employee_profile.organization_id,
        array['employer_admin']::public.app_role[]
      )
  )
)
with check (
  exists (
    select 1
    from public.employee_profiles employee_profile
    where employee_profile.id = employee_profile_id
      and public.has_active_org_role(
        employee_profile.organization_id,
        array['employer_admin']::public.app_role[]
      )
  )
);

create policy "appointments select own or organization support"
on public.appointments
for select
to authenticated
using (public.can_access_appointment(id));

create policy "appointments insert for employees admins and coordinators"
on public.appointments
for insert
to authenticated
with check (
  exists (
    select 1
    from public.employee_profiles employee_profile
    where employee_profile.id = employee_profile_id
      and (
        employee_profile.profile_id = auth.uid()
        or public.has_active_org_role(
          employee_profile.organization_id,
          array['employer_admin', 'care_coordinator']::public.app_role[]
        )
      )
  )
  and created_by = auth.uid()
);

create policy "appointments update for employees admins and coordinators"
on public.appointments
for update
to authenticated
using (
  public.can_access_appointment(id)
)
with check (
  exists (
    select 1
    from public.employee_profiles employee_profile
    where employee_profile.id = employee_profile_id
      and (
        employee_profile.profile_id = auth.uid()
        or public.has_active_org_role(
          employee_profile.organization_id,
          array['employer_admin', 'care_coordinator']::public.app_role[]
        )
      )
  )
);

create policy "claims select own or organization support"
on public.claims
for select
to authenticated
using (public.can_access_claim(id));

create policy "claims insert for employees admins and coordinators"
on public.claims
for insert
to authenticated
with check (
  exists (
    select 1
    from public.employee_profiles employee_profile
    where employee_profile.id = employee_profile_id
      and (
        employee_profile.profile_id = auth.uid()
        or public.has_active_org_role(
          employee_profile.organization_id,
          array['employer_admin', 'care_coordinator']::public.app_role[]
        )
      )
  )
  and created_by = auth.uid()
);

create policy "claims update for employees admins and coordinators"
on public.claims
for update
to authenticated
using (
  public.can_access_claim(id)
)
with check (
  exists (
    select 1
    from public.employee_profiles employee_profile
    where employee_profile.id = employee_profile_id
      and (
        employee_profile.profile_id = auth.uid()
        or public.has_active_org_role(
          employee_profile.organization_id,
          array['employer_admin', 'care_coordinator']::public.app_role[]
        )
      )
  )
);

create policy "claim_documents select from visible claims"
on public.claim_documents
for select
to authenticated
using (public.can_access_claim(claim_id));

create policy "claim_documents insert for visible claims"
on public.claim_documents
for insert
to authenticated
with check (
  public.can_access_claim(claim_id)
  and uploaded_by = auth.uid()
);

create policy "claim_documents update for uploader or organization support"
on public.claim_documents
for update
to authenticated
using (
  uploaded_by = auth.uid()
  or public.can_support_claim(claim_id)
)
with check (
  uploaded_by = auth.uid()
  or public.can_support_claim(claim_id)
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists organizations_set_updated_at on public.organizations;
create trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute procedure public.set_updated_at();

drop trigger if exists memberships_set_updated_at on public.memberships;
create trigger memberships_set_updated_at
  before update on public.memberships
  for each row execute procedure public.set_updated_at();

drop trigger if exists employee_profiles_set_updated_at on public.employee_profiles;
create trigger employee_profiles_set_updated_at
  before update on public.employee_profiles
  for each row execute procedure public.set_updated_at();

drop trigger if exists providers_set_updated_at on public.providers;
create trigger providers_set_updated_at
  before update on public.providers
  for each row execute procedure public.set_updated_at();

drop trigger if exists benefit_plans_set_updated_at on public.benefit_plans;
create trigger benefit_plans_set_updated_at
  before update on public.benefit_plans
  for each row execute procedure public.set_updated_at();

drop trigger if exists benefit_enrollments_set_updated_at on public.benefit_enrollments;
create trigger benefit_enrollments_set_updated_at
  before update on public.benefit_enrollments
  for each row execute procedure public.set_updated_at();

drop trigger if exists appointments_set_updated_at on public.appointments;
create trigger appointments_set_updated_at
  before update on public.appointments
  for each row execute procedure public.set_updated_at();

drop trigger if exists claims_set_updated_at on public.claims;
create trigger claims_set_updated_at
  before update on public.claims
  for each row execute procedure public.set_updated_at();
