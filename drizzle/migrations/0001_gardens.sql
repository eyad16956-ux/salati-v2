create table public.gardens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  stage integer not null default 1,
  state jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.gardens to authenticated;
grant all on public.gardens to service_role;

alter table public.gardens enable row level security;

create policy "own garden select"
  on public.gardens for select to authenticated
  using (user_id = auth.uid());

create policy "own garden insert"
  on public.gardens for insert to authenticated
  with check (user_id = auth.uid());

create policy "own garden update"
  on public.gardens for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "own garden delete"
  on public.gardens for delete to authenticated
  using (user_id = auth.uid());
