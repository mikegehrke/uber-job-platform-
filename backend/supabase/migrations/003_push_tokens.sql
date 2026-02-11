-- =========================
-- PUSH TOKENS (Expo Push)
-- =========================
create table push_tokens (
  id bigserial primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  expo_token text not null,
  platform text not null check (platform in ('ios', 'android')),
  created_at timestamptz not null default now(),
  unique (user_id, expo_token)
);

create index idx_push_tokens_user on push_tokens(user_id);

-- RLS: Users can manage their own tokens
alter table push_tokens enable row level security;

create policy "Users can insert own tokens"
  on push_tokens for insert
  with check (auth.uid() = user_id);

create policy "Users can read own tokens"
  on push_tokens for select
  using (auth.uid() = user_id);

create policy "Users can delete own tokens"
  on push_tokens for delete
  using (auth.uid() = user_id);

-- Service role can read all tokens (for push delivery)
create policy "Service can read all tokens"
  on push_tokens for select
  using (auth.role() = 'service_role');
