-- =========================
-- ENABLE RLS
-- =========================
alter table profiles enable row level security;
alter table jobs enable row level security;
alter table applications enable row level security;
alter table assignments enable row level security;
alter table contracts enable row level security;
alter table audit_logs enable row level security;

-- =========================
-- PROFILES
-- =========================

-- User can read own profile
create policy "profiles_select_own"
on profiles
for select
using (id = auth.uid());

-- User can update own profile
create policy "profiles_update_own"
on profiles
for update
using (id = auth.uid());

-- Admin can read all profiles
create policy "profiles_admin_all"
on profiles
for all
using (
  exists (
    select 1 from profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  )
);

-- =========================
-- JOBS
-- =========================

-- Anyone authenticated can read published jobs
create policy "jobs_select_published"
on jobs
for select
using (
  status = 'published'
  or employer_id = auth.uid()
);

-- Employer can create jobs
create policy "jobs_insert_employer"
on jobs
for insert
with check (
  employer_id = auth.uid()
  and exists (
    select 1 from profiles p
    where p.id = auth.uid()
      and p.role = 'employer'
  )
);

-- Employer can update own jobs
create policy "jobs_update_employer"
on jobs
for update
using (
  employer_id = auth.uid()
);

-- =========================
-- APPLICATIONS
-- =========================

-- Worker can see own applications
create policy "applications_select_worker"
on applications
for select
using (
  worker_id = auth.uid()
);

-- Employer can see applications for own jobs
create policy "applications_select_employer"
on applications
for select
using (
  exists (
    select 1 from jobs j
    where j.id = applications.job_id
      and j.employer_id = auth.uid()
  )
);

-- Worker can apply
create policy "applications_insert_worker"
on applications
for insert
with check (
  worker_id = auth.uid()
  and exists (
    select 1 from profiles p
    where p.id = auth.uid()
      and p.role = 'worker'
  )
);

-- =========================
-- ASSIGNMENTS
-- =========================

-- Worker or Employer can see assignment
create policy "assignments_select_parties"
on assignments
for select
using (
  worker_id = auth.uid()
  or exists (
    select 1 from jobs j
    where j.id = assignments.job_id
      and j.employer_id = auth.uid()
  )
);

-- Employer can create assignment
create policy "assignments_insert_employer"
on assignments
for insert
with check (
  exists (
    select 1 from jobs j
    where j.id = assignments.job_id
      and j.employer_id = auth.uid()
  )
);

-- Worker can update own assignment status
create policy "assignments_update_worker"
on assignments
for update
using (
  worker_id = auth.uid()
);

-- =========================
-- CONTRACTS
-- =========================

-- Worker or Employer can read contract
create policy "contracts_select_parties"
on contracts
for select
using (
  worker_id = auth.uid()
  or employer_id = auth.uid()
);

-- Backend (service role) creates contracts
create policy "contracts_insert_service"
on contracts
for insert
with check (
  auth.role() = 'service_role'
);

-- Backend updates contract
create policy "contracts_update_service"
on contracts
for update
using (
  auth.role() = 'service_role'
);

-- =========================
-- AUDIT LOGS
-- =========================

-- Only admin can read audit logs
create policy "audit_select_admin"
on audit_logs
for select
using (
  exists (
    select 1 from profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  )
);

-- Backend writes audit logs
create policy "audit_insert_service"
on audit_logs
for insert
with check (
  auth.role() = 'service_role'
);
