create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  latitude double precision not null,
  longitude double precision not null,
  timezone text not null default 'UTC',
  calc_method int not null default 5,
  reminder_minutes int not null default 0,
  athan_enabled boolean not null default true,
  language text not null default 'ar',
  last_sent_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

create policy "anyone insert subscription"
  on public.push_subscriptions for insert
  to anon, authenticated
  with check (true);

create policy "anyone update by endpoint"
  on public.push_subscriptions for update
  to anon, authenticated
  using (true) with check (true);

create policy "anyone delete by endpoint"
  on public.push_subscriptions for delete
  to anon, authenticated
  using (true);

create policy "anyone read own by endpoint"
  on public.push_subscriptions for select
  to anon, authenticated
  using (true);

create index push_subs_updated_idx on public.push_subscriptions(updated_at);