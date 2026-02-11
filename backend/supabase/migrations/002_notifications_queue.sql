-- =========================
-- NOTIFICATION QUEUE
-- =========================
create table notification_queue (
  id bigserial primary key,
  channel text not null,
  event_type text not null,
  payload jsonb not null,
  status text not null default 'pending'
    check (status in ('pending','processing','sent','failed','archived')),
  attempts int not null default 0,
  last_error text,
  scheduled_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index idx_notification_status on notification_queue(status);
create index idx_notification_scheduled on notification_queue(scheduled_at);

-- =========================
-- RATE LIMIT (PER USER)
-- =========================
create table notification_rate_limits (
  user_id uuid primary key,
  window_start timestamptz not null,
  count int not null default 0
);
