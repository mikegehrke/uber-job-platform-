-- =========================
-- EXTENSIONS
-- =========================
create extension if not exists "uuid-ossp";

-- =========================
-- ENUM TYPES (mirror shared-types)
-- =========================
create type job_status as enum (
  'draft',
  'published',
  'assigned',
  'in_progress',
  'completed',
  'cancelled'
);

create type application_status as enum (
  'applied',
  'withdrawn',
  'rejected',
  'accepted'
);

create type assignment_status as enum (
  'offered',
  'accepted',
  'in_progress',
  'completed',
  'cancelled'
);

create type contract_status as enum (
  'draft',
  'signed',
  'active',
  'archived',
  'void'
);

-- =========================
-- PROFILES (ROLES)
-- =========================
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('worker','employer','admin')),
  display_name text,
  created_at timestamptz not null default now()
);

-- =========================
-- JOBS
-- =========================
create table jobs (
  id uuid primary key default uuid_generate_v4(),
  employer_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  description text not null,
  location text not null,
  hourly_rate numeric(10,2) not null check (hourly_rate >= 0),
  status job_status not null default 'draft',
  created_at timestamptz not null default now()
);

create index idx_jobs_employer on jobs(employer_id);
create index idx_jobs_status on jobs(status);

-- =========================
-- APPLICATIONS
-- =========================
create table applications (
  id uuid primary key default uuid_generate_v4(),
  job_id uuid not null references jobs(id) on delete cascade,
  worker_id uuid not null references profiles(id) on delete cascade,
  status application_status not null default 'applied',
  created_at timestamptz not null default now(),
  unique (job_id, worker_id)
);

create index idx_applications_job on applications(job_id);
create index idx_applications_worker on applications(worker_id);
create index idx_applications_status on applications(status);

-- =========================
-- ASSIGNMENTS
-- =========================
create table assignments (
  id uuid primary key default uuid_generate_v4(),
  job_id uuid not null references jobs(id) on delete cascade,
  worker_id uuid not null references profiles(id) on delete cascade,
  status assignment_status not null default 'offered',
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (job_id, worker_id)
);

create index idx_assignments_job on assignments(job_id);
create index idx_assignments_worker on assignments(worker_id);
create index idx_assignments_status on assignments(status);

-- =========================
-- CONTRACTS
-- =========================
create table contracts (
  id uuid primary key default uuid_generate_v4(),
  job_id uuid not null references jobs(id) on delete cascade,
  worker_id uuid not null references profiles(id) on delete cascade,
  employer_id uuid not null references profiles(id) on delete cascade,
  status contract_status not null default 'draft',
  pdf_url text,
  hash text,
  created_at timestamptz not null default now(),
  unique (job_id, worker_id)
);

create index idx_contracts_job on contracts(job_id);
create index idx_contracts_worker on contracts(worker_id);
create index idx_contracts_employer on contracts(employer_id);
create index idx_contracts_status on contracts(status);

-- =========================
-- AUDIT LOG (foundation)
-- =========================
create table audit_logs (
  id bigserial primary key,
  actor_id uuid,
  entity text not null,
  entity_id uuid,
  action text not null,
  payload jsonb,
  created_at timestamptz not null default now()
);

create index idx_audit_entity on audit_logs(entity);
create index idx_audit_entity_id on audit_logs(entity_id);
create index idx_audit_actor on audit_logs(actor_id);

-- =========================
-- BASIC TRIGGERS (timestamps)
-- =========================
create or replace function set_completed_timestamp()
returns trigger as $$
begin
  if new.status = 'completed' and old.status is distinct from new.status then
    new.completed_at = now();
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_assignments_completed
before update on assignments
for each row
execute function set_completed_timestamp();
