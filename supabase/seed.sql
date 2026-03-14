-- Demo auth users for local or reset environments.
-- All seeded accounts use password: DemoPass123!
with demo_auth_users as (
  select *
  from (
    values
      (
        '20000000-0000-0000-0000-000000000001'::uuid,
        'avery.admin@luma.demo.test',
        'Avery Brooks',
        'employer_admin',
        'Luma Health Co'
      ),
      (
        '20000000-0000-0000-0000-000000000002'::uuid,
        'priya.coordinator@luma.demo.test',
        'Priya Shah',
        'care_coordinator',
        'Luma Health Co'
      ),
      (
        '20000000-0000-0000-0000-000000000003'::uuid,
        'daniel.employee@luma.demo.test',
        'Daniel Kim',
        'employee',
        'Luma Health Co'
      ),
      (
        '20000000-0000-0000-0000-000000000004'::uuid,
        'maya.employee@luma.demo.test',
        'Maya Patel',
        'employee',
        'Luma Health Co'
      ),
      (
        '20000000-0000-0000-0000-000000000005'::uuid,
        'noah.employee@luma.demo.test',
        'Noah Martinez',
        'employee',
        'Luma Health Co'
      ),
      (
        '20000000-0000-0000-0000-000000000006'::uuid,
        'elena.admin@northstar.demo.test',
        'Elena Torres',
        'employer_admin',
        'Northstar Fabrication'
      ),
      (
        '20000000-0000-0000-0000-000000000007'::uuid,
        'jordan.coordinator@northstar.demo.test',
        'Jordan Lee',
        'care_coordinator',
        'Northstar Fabrication'
      ),
      (
        '20000000-0000-0000-0000-000000000008'::uuid,
        'rina.employee@northstar.demo.test',
        'Rina Kapoor',
        'employee',
        'Northstar Fabrication'
      )
  ) as seeded_user(id, email, full_name, app_role, organization_name)
)
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
select
  '00000000-0000-0000-0000-000000000000'::uuid,
  id,
  'authenticated',
  'authenticated',
  email,
  crypt('DemoPass123!', gen_salt('bf')),
  timezone('utc', now()),
  jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email')),
  jsonb_build_object(
    'full_name',
    full_name,
    'seeded_role',
    app_role,
    'seeded_organization',
    organization_name
  ),
  timezone('utc', now()),
  timezone('utc', now())
from demo_auth_users
on conflict (id) do update
set
  email = excluded.email,
  encrypted_password = excluded.encrypted_password,
  email_confirmed_at = excluded.email_confirmed_at,
  raw_app_meta_data = excluded.raw_app_meta_data,
  raw_user_meta_data = excluded.raw_user_meta_data,
  updated_at = timezone('utc', now());

with demo_auth_users as (
  select *
  from (
    values
      ('20000000-0000-0000-0000-000000000001'::uuid),
      ('20000000-0000-0000-0000-000000000002'::uuid),
      ('20000000-0000-0000-0000-000000000003'::uuid),
      ('20000000-0000-0000-0000-000000000004'::uuid),
      ('20000000-0000-0000-0000-000000000005'::uuid),
      ('20000000-0000-0000-0000-000000000006'::uuid),
      ('20000000-0000-0000-0000-000000000007'::uuid),
      ('20000000-0000-0000-0000-000000000008'::uuid)
  ) as seeded_user(id)
)
delete from auth.identities
where provider = 'email'
  and user_id in (select id from demo_auth_users);

with demo_auth_users as (
  select *
  from (
    values
      (
        '20000000-0000-0000-0000-000000000001'::uuid,
        'avery.admin@luma.demo.test'
      ),
      (
        '20000000-0000-0000-0000-000000000002'::uuid,
        'priya.coordinator@luma.demo.test'
      ),
      (
        '20000000-0000-0000-0000-000000000003'::uuid,
        'daniel.employee@luma.demo.test'
      ),
      (
        '20000000-0000-0000-0000-000000000004'::uuid,
        'maya.employee@luma.demo.test'
      ),
      (
        '20000000-0000-0000-0000-000000000005'::uuid,
        'noah.employee@luma.demo.test'
      ),
      (
        '20000000-0000-0000-0000-000000000006'::uuid,
        'elena.admin@northstar.demo.test'
      ),
      (
        '20000000-0000-0000-0000-000000000007'::uuid,
        'jordan.coordinator@northstar.demo.test'
      ),
      (
        '20000000-0000-0000-0000-000000000008'::uuid,
        'rina.employee@northstar.demo.test'
      )
  ) as seeded_user(id, email)
)
insert into auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
)
select
  id,
  id,
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true),
  'email',
  email,
  timezone('utc', now()),
  timezone('utc', now()),
  timezone('utc', now())
from demo_auth_users
on conflict (id) do update
set
  identity_data = excluded.identity_data,
  provider_id = excluded.provider_id,
  last_sign_in_at = excluded.last_sign_in_at,
  updated_at = timezone('utc', now());

insert into public.projects (
  id,
  title,
  description,
  status,
  progress,
  owner_name,
  is_demo
)
values
  (
    '10000000-0000-0000-0000-000000000001',
    'Pitch Sprint',
    'Turn a rough idea into a launch-ready landing page with AI support.',
    'Building',
    68,
    'Starter Seed',
    true
  ),
  (
    '10000000-0000-0000-0000-000000000002',
    'Feedback Radar',
    'Collect prioritized feature requests and ship in weekly cycles.',
    'Idea',
    24,
    'Starter Seed',
    true
  ),
  (
    '10000000-0000-0000-0000-000000000003',
    'Demo Metrics',
    'Track onboarding and conversion signals from each session.',
    'Launched',
    91,
    'Starter Seed',
    true
  )
on conflict (id) do update
set
  title = excluded.title,
  description = excluded.description,
  status = excluded.status,
  progress = excluded.progress,
  owner_name = excluded.owner_name,
  is_demo = excluded.is_demo,
  updated_at = timezone('utc', now());

insert into public.project_updates (id, project_id, event, created_at)
values
  (
    '10000000-0000-0000-0000-000000000101',
    '10000000-0000-0000-0000-000000000001',
    'Pitch Sprint generated seed plan.',
    timezone('utc', now()) - interval '3 days'
  ),
  (
    '10000000-0000-0000-0000-000000000102',
    '10000000-0000-0000-0000-000000000001',
    'Pitch Sprint created by seed flow.',
    timezone('utc', now()) - interval '2 days'
  ),
  (
    '10000000-0000-0000-0000-000000000103',
    '10000000-0000-0000-0000-000000000002',
    'Feedback Radar marked as public demo.',
    timezone('utc', now()) - interval '36 hours'
  ),
  (
    '10000000-0000-0000-0000-000000000104',
    '10000000-0000-0000-0000-000000000003',
    'Demo Metrics imported sample growth data.',
    timezone('utc', now()) - interval '18 hours'
  )
on conflict (id) do update
set
  project_id = excluded.project_id,
  event = excluded.event,
  created_at = excluded.created_at;

insert into public.profiles (
  id,
  full_name,
  phone,
  avatar_url
)
values
  (
    '20000000-0000-0000-0000-000000000001',
    'Avery Brooks',
    '+1-415-555-0101',
    'https://example.com/avatars/avery.png'
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    'Priya Shah',
    '+1-415-555-0102',
    'https://example.com/avatars/priya.png'
  ),
  (
    '20000000-0000-0000-0000-000000000003',
    'Daniel Kim',
    '+1-415-555-0103',
    'https://example.com/avatars/daniel.png'
  ),
  (
    '20000000-0000-0000-0000-000000000004',
    'Maya Patel',
    '+1-415-555-0104',
    'https://example.com/avatars/maya.png'
  ),
  (
    '20000000-0000-0000-0000-000000000005',
    'Noah Martinez',
    '+1-415-555-0105',
    'https://example.com/avatars/noah.png'
  ),
  (
    '20000000-0000-0000-0000-000000000006',
    'Elena Torres',
    '+1-415-555-0106',
    'https://example.com/avatars/elena.png'
  ),
  (
    '20000000-0000-0000-0000-000000000007',
    'Jordan Lee',
    '+1-415-555-0107',
    'https://example.com/avatars/jordan.png'
  ),
  (
    '20000000-0000-0000-0000-000000000008',
    'Rina Kapoor',
    '+1-415-555-0108',
    'https://example.com/avatars/rina.png'
  )
on conflict (id) do update
set
  full_name = excluded.full_name,
  phone = excluded.phone,
  avatar_url = excluded.avatar_url,
  updated_at = timezone('utc', now());

insert into public.organizations (
  id,
  name,
  slug,
  created_by
)
values
  (
    '30000000-0000-0000-0000-000000000001',
    'Luma Health Co',
    'luma-health-co',
    '20000000-0000-0000-0000-000000000001'
  ),
  (
    '30000000-0000-0000-0000-000000000002',
    'Northstar Fabrication',
    'northstar-fabrication',
    '20000000-0000-0000-0000-000000000006'
  )
on conflict (id) do update
set
  name = excluded.name,
  slug = excluded.slug,
  created_by = excluded.created_by,
  updated_at = timezone('utc', now());

insert into public.memberships (
  id,
  organization_id,
  profile_id,
  role,
  status
)
values
  (
    '40000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'employer_admin',
    'active'
  ),
  (
    '40000000-0000-0000-0000-000000000002',
    '30000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000002',
    'care_coordinator',
    'active'
  ),
  (
    '40000000-0000-0000-0000-000000000003',
    '30000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000003',
    'employee',
    'active'
  ),
  (
    '40000000-0000-0000-0000-000000000004',
    '30000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000004',
    'employee',
    'active'
  ),
  (
    '40000000-0000-0000-0000-000000000005',
    '30000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000005',
    'employee',
    'active'
  ),
  (
    '40000000-0000-0000-0000-000000000006',
    '30000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000006',
    'employer_admin',
    'active'
  ),
  (
    '40000000-0000-0000-0000-000000000007',
    '30000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000007',
    'care_coordinator',
    'active'
  ),
  (
    '40000000-0000-0000-0000-000000000008',
    '30000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000008',
    'employee',
    'active'
  )
on conflict (id) do update
set
  organization_id = excluded.organization_id,
  profile_id = excluded.profile_id,
  role = excluded.role,
  status = excluded.status,
  updated_at = timezone('utc', now());

insert into public.employee_profiles (
  id,
  organization_id,
  profile_id,
  employee_number,
  date_of_birth,
  phone,
  department,
  job_title,
  hire_date,
  eligibility_status
)
values
  (
    '50000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000003',
    'LUMA-1001',
    '1992-04-18',
    '+1-415-555-0103',
    'Product',
    'Product Designer',
    '2023-02-13',
    'eligible'
  ),
  (
    '50000000-0000-0000-0000-000000000002',
    '30000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000004',
    'LUMA-1002',
    '1989-08-07',
    '+1-415-555-0104',
    'Operations',
    'Operations Manager',
    '2022-07-25',
    'eligible'
  ),
  (
    '50000000-0000-0000-0000-000000000003',
    '30000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000005',
    'LUMA-1003',
    '1995-12-01',
    '+1-415-555-0105',
    'Engineering',
    'Frontend Engineer',
    '2024-01-08',
    'eligible'
  ),
  (
    '50000000-0000-0000-0000-000000000004',
    '30000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000008',
    'NSF-2001',
    '1990-06-20',
    '+1-415-555-0108',
    'Manufacturing',
    'Line Supervisor',
    '2021-10-11',
    'eligible'
  )
on conflict (id) do update
set
  organization_id = excluded.organization_id,
  profile_id = excluded.profile_id,
  employee_number = excluded.employee_number,
  date_of_birth = excluded.date_of_birth,
  phone = excluded.phone,
  department = excluded.department,
  job_title = excluded.job_title,
  hire_date = excluded.hire_date,
  eligibility_status = excluded.eligibility_status,
  updated_at = timezone('utc', now());

insert into public.providers (
  id,
  organization_id,
  name,
  provider_type,
  specialty,
  email,
  phone,
  city,
  state,
  accepting_new_patients,
  metadata
)
values
  (
    '60000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000001',
    'Golden Gate Primary Care',
    'clinic',
    'Primary Care',
    'intake@goldengateprimary.test',
    '+1-415-555-0201',
    'San Francisco',
    'CA',
    true,
    '{"network":"Aetna Choice","languages":["English","Spanish"]}'::jsonb
  ),
  (
    '60000000-0000-0000-0000-000000000002',
    '30000000-0000-0000-0000-000000000001',
    'Bayview Dental Studio',
    'dental_office',
    'Dental',
    'welcome@bayviewdental.test',
    '+1-415-555-0202',
    'Oakland',
    'CA',
    true,
    '{"network":"Delta Dental PPO","languages":["English","Tagalog"]}'::jsonb
  ),
  (
    '60000000-0000-0000-0000-000000000003',
    '30000000-0000-0000-0000-000000000002',
    'Northstar Occupational Health',
    'clinic',
    'Occupational Health',
    'care@northstaroh.test',
    '+1-312-555-0203',
    'Chicago',
    'IL',
    true,
    '{"network":"BCBS IL","hours":"7am-6pm"}'::jsonb
  )
on conflict (id) do update
set
  organization_id = excluded.organization_id,
  name = excluded.name,
  provider_type = excluded.provider_type,
  specialty = excluded.specialty,
  email = excluded.email,
  phone = excluded.phone,
  city = excluded.city,
  state = excluded.state,
  accepting_new_patients = excluded.accepting_new_patients,
  metadata = excluded.metadata,
  updated_at = timezone('utc', now());

insert into public.benefit_plans (
  id,
  organization_id,
  name,
  plan_code,
  plan_type,
  carrier_name,
  status,
  coverage_start_date,
  coverage_end_date,
  metadata
)
values
  (
    '70000000-0000-0000-0000-000000000001',
    '30000000-0000-0000-0000-000000000001',
    'Luma Silver PPO',
    'LUMA-MED-01',
    'medical',
    'Aetna',
    'active',
    '2026-01-01',
    '2026-12-31',
    '{"deductible_individual":1500,"oop_max":6500}'::jsonb
  ),
  (
    '70000000-0000-0000-0000-000000000002',
    '30000000-0000-0000-0000-000000000001',
    'Luma Dental Plus',
    'LUMA-DEN-01',
    'dental',
    'Delta Dental',
    'active',
    '2026-01-01',
    '2026-12-31',
    '{"annual_max":2000,"preventive_covered":true}'::jsonb
  ),
  (
    '70000000-0000-0000-0000-000000000003',
    '30000000-0000-0000-0000-000000000002',
    'Northstar Core Health',
    'NSF-MED-01',
    'medical',
    'Blue Cross Blue Shield',
    'active',
    '2026-01-01',
    '2026-12-31',
    '{"deductible_individual":1750,"virtual_care":true}'::jsonb
  )
on conflict (id) do update
set
  organization_id = excluded.organization_id,
  name = excluded.name,
  plan_code = excluded.plan_code,
  plan_type = excluded.plan_type,
  carrier_name = excluded.carrier_name,
  status = excluded.status,
  coverage_start_date = excluded.coverage_start_date,
  coverage_end_date = excluded.coverage_end_date,
  metadata = excluded.metadata,
  updated_at = timezone('utc', now());

insert into public.benefit_enrollments (
  id,
  benefit_plan_id,
  employee_profile_id,
  status,
  coverage_level,
  effective_date,
  termination_date,
  member_number
)
values
  (
    '80000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000001',
    'active',
    'employee_only',
    '2026-01-01',
    null,
    'AET-LUMA-1001'
  ),
  (
    '80000000-0000-0000-0000-000000000002',
    '70000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000002',
    'active',
    'family',
    '2026-01-01',
    null,
    'AET-LUMA-1002'
  ),
  (
    '80000000-0000-0000-0000-000000000003',
    '70000000-0000-0000-0000-000000000002',
    '50000000-0000-0000-0000-000000000003',
    'active',
    'employee_only',
    '2026-01-01',
    null,
    'DEL-LUMA-1003'
  ),
  (
    '80000000-0000-0000-0000-000000000004',
    '70000000-0000-0000-0000-000000000003',
    '50000000-0000-0000-0000-000000000004',
    'active',
    'employee_plus_spouse',
    '2026-01-01',
    null,
    'BCBS-NSF-2001'
  )
on conflict (id) do update
set
  benefit_plan_id = excluded.benefit_plan_id,
  employee_profile_id = excluded.employee_profile_id,
  status = excluded.status,
  coverage_level = excluded.coverage_level,
  effective_date = excluded.effective_date,
  termination_date = excluded.termination_date,
  member_number = excluded.member_number,
  updated_at = timezone('utc', now());

insert into public.appointments (
  id,
  employee_profile_id,
  provider_id,
  care_coordinator_membership_id,
  created_by,
  appointment_type,
  scheduled_at,
  ends_at,
  status,
  location,
  notes
)
values
  (
    '90000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000001',
    '60000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000002',
    'annual_physical',
    '2026-03-20T17:00:00Z',
    '2026-03-20T17:45:00Z',
    'scheduled',
    'Golden Gate Primary Care, Suite 400',
    'Employee requested first-available preventive visit.'
  ),
  (
    '90000000-0000-0000-0000-000000000002',
    '50000000-0000-0000-0000-000000000002',
    '60000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    'follow_up',
    '2026-03-18T22:30:00Z',
    '2026-03-18T23:00:00Z',
    'scheduled',
    'Telehealth',
    'Benefits team arranged a PCP follow-up after urgent care.'
  ),
  (
    '90000000-0000-0000-0000-000000000003',
    '50000000-0000-0000-0000-000000000003',
    '60000000-0000-0000-0000-000000000002',
    '40000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000003',
    'dental_cleaning',
    '2026-02-26T19:00:00Z',
    '2026-02-26T19:30:00Z',
    'completed',
    'Bayview Dental Studio',
    'Routine six-month cleaning completed on time.'
  ),
  (
    '90000000-0000-0000-0000-000000000004',
    '50000000-0000-0000-0000-000000000004',
    '60000000-0000-0000-0000-000000000003',
    '40000000-0000-0000-0000-000000000007',
    '20000000-0000-0000-0000-000000000007',
    'ergonomic_assessment',
    '2026-03-22T14:00:00Z',
    '2026-03-22T14:30:00Z',
    'scheduled',
    'Northstar Occupational Health',
    'Coordinator booked evaluation tied to workstation strain report.'
  )
on conflict (id) do update
set
  employee_profile_id = excluded.employee_profile_id,
  provider_id = excluded.provider_id,
  care_coordinator_membership_id = excluded.care_coordinator_membership_id,
  created_by = excluded.created_by,
  appointment_type = excluded.appointment_type,
  scheduled_at = excluded.scheduled_at,
  ends_at = excluded.ends_at,
  status = excluded.status,
  location = excluded.location,
  notes = excluded.notes,
  updated_at = timezone('utc', now());

insert into public.claims (
  id,
  employee_profile_id,
  benefit_enrollment_id,
  provider_id,
  appointment_id,
  created_by,
  claim_number,
  status,
  service_date,
  submitted_at,
  amount_cents,
  approved_amount_cents,
  currency,
  diagnosis_code,
  procedure_code,
  notes
)
values
  (
    '95000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000001',
    '80000000-0000-0000-0000-000000000001',
    '60000000-0000-0000-0000-000000000001',
    null,
    '20000000-0000-0000-0000-000000000003',
    'CLM-LUMA-1001',
    'submitted',
    '2026-01-14',
    '2026-01-16T18:00:00Z',
    24000,
    0,
    'USD',
    'Z00.00',
    '99395',
    'Preventive primary care reimbursement submitted by the employee.'
  ),
  (
    '95000000-0000-0000-0000-000000000002',
    '50000000-0000-0000-0000-000000000002',
    '80000000-0000-0000-0000-000000000002',
    '60000000-0000-0000-0000-000000000001',
    null,
    '20000000-0000-0000-0000-000000000001',
    'CLM-LUMA-1002',
    'approved',
    '2026-02-08',
    '2026-02-10T20:15:00Z',
    32500,
    28000,
    'USD',
    'M54.50',
    '99213',
    'Follow-up visit approved after benefits review and pricing adjustment.'
  ),
  (
    '95000000-0000-0000-0000-000000000003',
    '50000000-0000-0000-0000-000000000003',
    '80000000-0000-0000-0000-000000000003',
    '60000000-0000-0000-0000-000000000002',
    '90000000-0000-0000-0000-000000000003',
    '20000000-0000-0000-0000-000000000005',
    'CLM-LUMA-1003',
    'paid',
    '2026-02-26',
    '2026-02-27T16:30:00Z',
    18500,
    18500,
    'USD',
    'Z01.20',
    'D1110',
    'Dental cleaning claim linked to the completed appointment and fully paid.'
  ),
  (
    '95000000-0000-0000-0000-000000000004',
    '50000000-0000-0000-0000-000000000004',
    '80000000-0000-0000-0000-000000000004',
    '60000000-0000-0000-0000-000000000003',
    null,
    '20000000-0000-0000-0000-000000000008',
    'CLM-NSF-2001',
    'in_review',
    '2026-03-03',
    '2026-03-05T15:00:00Z',
    41000,
    0,
    'USD',
    'M79.10',
    '97110',
    'Occupational therapy documentation is under review before adjudication.'
  ),
  (
    '95000000-0000-0000-0000-000000000005',
    '50000000-0000-0000-0000-000000000001',
    '80000000-0000-0000-0000-000000000001',
    '60000000-0000-0000-0000-000000000001',
    null,
    '20000000-0000-0000-0000-000000000002',
    'CLM-LUMA-1004',
    'draft',
    '2026-03-09',
    null,
    12900,
    0,
    'USD',
    'J02.9',
    '99212',
    'Draft claim started by the coordinator for an urgent sore-throat visit.'
  ),
  (
    '95000000-0000-0000-0000-000000000006',
    '50000000-0000-0000-0000-000000000002',
    '80000000-0000-0000-0000-000000000002',
    '60000000-0000-0000-0000-000000000001',
    null,
    '20000000-0000-0000-0000-000000000004',
    'CLM-LUMA-1005',
    'denied',
    '2026-01-22',
    '2026-01-24T19:45:00Z',
    9600,
    0,
    'USD',
    'R51.9',
    '99051',
    'After-hours service fee was denied as a non-covered expense.'
  )
on conflict (id) do update
set
  employee_profile_id = excluded.employee_profile_id,
  benefit_enrollment_id = excluded.benefit_enrollment_id,
  provider_id = excluded.provider_id,
  appointment_id = excluded.appointment_id,
  created_by = excluded.created_by,
  claim_number = excluded.claim_number,
  status = excluded.status,
  service_date = excluded.service_date,
  submitted_at = excluded.submitted_at,
  amount_cents = excluded.amount_cents,
  approved_amount_cents = excluded.approved_amount_cents,
  currency = excluded.currency,
  diagnosis_code = excluded.diagnosis_code,
  procedure_code = excluded.procedure_code,
  notes = excluded.notes,
  updated_at = timezone('utc', now());
