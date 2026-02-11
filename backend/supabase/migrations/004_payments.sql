-- =========================
-- STEP 31: PAYMENTS & MONETIZATION v1.0
-- Stripe Connect Escrow-ähnlicher Flow
-- =========================

-- =========================
-- ENUM TYPES
-- =========================
create type payment_intent_status as enum (
  'requires_payment_method',
  'requires_confirmation',
  'requires_action',
  'processing',
  'authorized',
  'captured',
  'cancelled',
  'failed',
  'refunded',
  'partially_refunded'
);

create type payout_status as enum (
  'pending',
  'processing',
  'paid',
  'failed',
  'cancelled'
);

create type onboarding_status as enum (
  'not_started',
  'in_progress',
  'complete',
  'restricted'
);

-- =========================
-- PAYMENT CUSTOMERS (Employer → Stripe Customer)
-- =========================
create table payment_customers (
  id bigserial primary key,
  employer_id uuid not null references profiles(id) on delete cascade,
  stripe_customer_id text not null unique,
  created_at timestamptz not null default now(),
  unique (employer_id)
);

create index idx_payment_customers_employer on payment_customers(employer_id);

-- =========================
-- PAYMENT METHODS (Employer cards/bank)
-- =========================
create table payment_methods (
  id bigserial primary key,
  employer_id uuid not null references profiles(id) on delete cascade,
  stripe_pm_id text not null unique,
  brand text not null default '',
  last4 text not null default '',
  exp_month smallint not null default 0,
  exp_year smallint not null default 0,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_payment_methods_employer on payment_methods(employer_id);

-- =========================
-- CONNECTED ACCOUNTS (Worker → Stripe Connect)
-- =========================
create table connected_accounts (
  id bigserial primary key,
  worker_id uuid not null references profiles(id) on delete cascade,
  stripe_account_id text not null unique,
  onboarding_status onboarding_status not null default 'not_started',
  payouts_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (worker_id)
);

create index idx_connected_accounts_worker on connected_accounts(worker_id);

-- =========================
-- PAYMENT INTENTS (Assignment-level escrow)
-- =========================
create table payment_intents (
  id uuid primary key default uuid_generate_v4(),
  assignment_id uuid not null references assignments(id) on delete cascade,
  job_id uuid not null references jobs(id) on delete cascade,
  employer_id uuid not null references profiles(id) on delete cascade,
  worker_id uuid not null references profiles(id) on delete cascade,
  stripe_pi_id text unique,
  status payment_intent_status not null default 'requires_payment_method',
  amount integer not null check (amount > 0),         -- in cents
  currency text not null default 'eur',
  platform_fee integer not null default 0,             -- in cents
  capture_method text not null default 'manual',
  idempotency_key text not null unique,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_pi_assignment on payment_intents(assignment_id);
create index idx_pi_employer on payment_intents(employer_id);
create index idx_pi_worker on payment_intents(worker_id);
create index idx_pi_stripe on payment_intents(stripe_pi_id);
create index idx_pi_status on payment_intents(status);

-- =========================
-- PAYOUTS (Worker earnings)
-- =========================
create table payouts (
  id uuid primary key default uuid_generate_v4(),
  worker_id uuid not null references profiles(id) on delete cascade,
  assignment_id uuid not null references assignments(id) on delete cascade,
  payment_intent_id uuid not null references payment_intents(id) on delete cascade,
  stripe_transfer_id text unique,
  amount integer not null check (amount > 0),          -- in cents (worker's share)
  currency text not null default 'eur',
  status payout_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_payouts_worker on payouts(worker_id);
create index idx_payouts_assignment on payouts(assignment_id);
create index idx_payouts_status on payouts(status);

-- =========================
-- UPDATED_AT TRIGGER
-- =========================
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_pi_updated before update on payment_intents
for each row execute function set_updated_at();

create trigger trg_payouts_updated before update on payouts
for each row execute function set_updated_at();

create trigger trg_connected_accounts_updated before update on connected_accounts
for each row execute function set_updated_at();

-- =========================
-- ROW LEVEL SECURITY
-- =========================

-- payment_customers
alter table payment_customers enable row level security;

create policy "Employer reads own customer"
  on payment_customers for select using (auth.uid() = employer_id);

create policy "Employer inserts own customer"
  on payment_customers for insert with check (auth.uid() = employer_id);

create policy "Service role full access payment_customers"
  on payment_customers for all using (
    current_setting('request.jwt.claims', true)::jsonb->>'role' = 'service_role'
  );

-- payment_methods
alter table payment_methods enable row level security;

create policy "Employer reads own methods"
  on payment_methods for select using (auth.uid() = employer_id);

create policy "Employer inserts own methods"
  on payment_methods for insert with check (auth.uid() = employer_id);

create policy "Employer updates own methods"
  on payment_methods for update using (auth.uid() = employer_id);

create policy "Employer deletes own methods"
  on payment_methods for delete using (auth.uid() = employer_id);

create policy "Service role full access payment_methods"
  on payment_methods for all using (
    current_setting('request.jwt.claims', true)::jsonb->>'role' = 'service_role'
  );

-- connected_accounts
alter table connected_accounts enable row level security;

create policy "Worker reads own connected account"
  on connected_accounts for select using (auth.uid() = worker_id);

create policy "Worker inserts own connected account"
  on connected_accounts for insert with check (auth.uid() = worker_id);

create policy "Service role full access connected_accounts"
  on connected_accounts for all using (
    current_setting('request.jwt.claims', true)::jsonb->>'role' = 'service_role'
  );

-- payment_intents
alter table payment_intents enable row level security;

create policy "Employer reads own payment intents"
  on payment_intents for select using (auth.uid() = employer_id);

create policy "Worker reads own assignment payment status"
  on payment_intents for select using (
    auth.uid() = worker_id
  );

create policy "Service role full access payment_intents"
  on payment_intents for all using (
    current_setting('request.jwt.claims', true)::jsonb->>'role' = 'service_role'
  );

-- payouts
alter table payouts enable row level security;

create policy "Worker reads own payouts"
  on payouts for select using (auth.uid() = worker_id);

create policy "Service role full access payouts"
  on payouts for all using (
    current_setting('request.jwt.claims', true)::jsonb->>'role' = 'service_role'
  );
