-- ═══════════════════════════════════════════════════════════════════
--  صلاتك — نسخ السجلّ + المجتمع + الإدارة
--
--  مفيش أي قيمة تملأها هنا. الملف بيشتغل زي ما هو.
--
--  المالك بيتحدد تلقائياً وقت تشغيل الملف:
--    • لو في حساب واحد بس في public.profiles ← هو المالك، والملف بيربطه.
--    • لو في أكتر من حساب ← الملف بيوقف وبيقول كده، ومش بيخمّن.
--    • لو مفيش ولا حساب ← مفيش مالك دلوقتي، وأول حساب يعمل ويدخل
--      يلاقي في «حسابي» زرار «اربط حسابي كمالك» ويدوس عليه مرة واحدة.
--  مش مطلوب منك تنسخ أي معرّف ولا تعدّل أي سطر.
-- ═══════════════════════════════════════════════════════════════════

-- ── 0) مالك التطبيق ─────────────────────────────────────────────────
create table if not exists public.app_owner (
  id uuid primary key references public.profiles(id) on delete cascade
);
alter table public.app_owner enable row level security;
-- مفيش أي policy: محدش يقدر يقرأ أو يكتب الجدول ده من التطبيق.
revoke all on public.app_owner from authenticated, anon;

do $$
declare
  v_count int;
  v_owner uuid;
  v_names text;
begin
  if exists (select 1 from public.app_owner) then
    raise notice 'المالك متسجل خلاص — مفيش تغيير.';
    return;
  end if;

  select count(*) into v_count from public.profiles;

  if v_count = 1 then
    select id into v_owner from public.profiles limit 1;
    insert into public.app_owner (id) values (v_owner);
    raise notice 'تم ربط المالك: الحساب الوحيد الموجود (%).', v_owner;
  elsif v_count > 1 then
    select string_agg(coalesce(username, id::text), ', ' order by username)
      into v_names from public.profiles;
    raise exception
      'مش هخمّن: في % حساب في profiles (%). الملف مش بيربط حد. لو عايز تحدد المالك، شغّل: insert into public.app_owner (id) values (''المعرّف'');',
      v_count, v_names;
  else
    raise notice 'مفيش حسابات لسه — المالك هيتحدد من التطبيق بعد ما تعمل حسابك (زرار «اربط حسابي كمالك» في «حسابي»).';
  end if;
end $$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select exists (select 1 from public.app_owner o where o.id = auth.uid());
$$;

grant execute on function public.is_owner() to authenticated;

-- الربط مرة واحدة: أول حساب يدوس «اربط حسابي كمالك» وهو مفيش مالك، بيبقى هو.
-- بعد أول مرة، الدالة بترجع false ومحدش تاني يقدر ياخد الصلاحية.
create or replace function public.claim_owner()
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if auth.uid() is null then
    return false;
  end if;
  if exists (select 1 from public.app_owner) then
    return false;
  end if;
  insert into public.app_owner (id) values (auth.uid());
  insert into public.user_roles (user_id, role) values (auth.uid(), 'admin')
  on conflict do nothing;
  return true;
end;
$$;

grant execute on function public.claim_owner() to authenticated;

-- هل في مالك متسجل خلاص؟ (بيرجع boolean بس، مش المعرّف)
create or replace function public.owner_taken()
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select exists (select 1 from public.app_owner);
$$;

grant execute on function public.owner_taken() to authenticated;

-- لو المالك اتحدد يدوي فوق، الدور بياخد نفس المعرّف.
insert into public.user_roles (user_id, role)
select o.id, 'admin' from public.app_owner o
on conflict do nothing;

-- ── 1) سجلّ الصلوات على السحابة ─────────────────────────────────────
create table if not exists public.prayer_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  log jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.prayer_logs to authenticated;
grant all on public.prayer_logs to service_role;
alter table public.prayer_logs enable row level security;

drop policy if exists "own log select" on public.prayer_logs;
create policy "own log select" on public.prayer_logs for select to authenticated
  using (user_id = auth.uid() or public.is_owner());
drop policy if exists "own log insert" on public.prayer_logs;
create policy "own log insert" on public.prayer_logs for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists "own log update" on public.prayer_logs;
create policy "own log update" on public.prayer_logs for update to authenticated
  using (user_id = auth.uid() or public.is_owner())
  with check (user_id = auth.uid() or public.is_owner());
drop policy if exists "own log delete" on public.prayer_logs;
create policy "own log delete" on public.prayer_logs for delete to authenticated
  using (user_id = auth.uid() or public.is_owner());

-- ── 2) الملف الشخصي: الاسم الظاهر والصورة والشارة والظهور ───────────
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists avatar_id text;
alter table public.profiles add column if not exists badge_id text;
-- الظهور في المجتمع العام: مفعّل افتراضياً. اللي بيقفله بيختفي من لوحة المجتمع
-- العام ومن البحث العام بس. المجتمع الخاص بين الأصدقاء شغال مهما قفل،
-- وهو لسه شايف نفسه وحديقته وتقدمه عادي.
alter table public.profiles add column if not exists show_in_community boolean not null default true;

-- القراءة: الأعضاء الظاهرين في المجتمع العام، وكمان صاحب الصف نفسه،
-- وصاحب التطبيق، وأي حد بينه وبينه صداقة — لأن المجتمع الخاص بين الأصدقاء
-- شغال مهما كان مفتاح الظهور العام مقفول.
-- القاعدة دي هي اللي بتخفي المخفي من المجتمع العام على مستوى قاعدة البيانات،
-- مش بس في الشاشة.
do $$
declare r record;
begin
  for r in select policyname from pg_policies
           where schemaname = 'public' and tablename = 'profiles' and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.profiles', r.policyname);
  end loop;
end $$;

-- الأصدقاء: الجدول موجود من أول migrations، والـ create ده بيضمن إن
-- القاعدة تحت تشتغل حتى على مشروع جديد فيه الملف ده لوحده.
create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, friend_id),
  check (user_id <> friend_id)
);

drop policy if exists "members see visible profiles" on public.profiles;
create policy "members see visible profiles" on public.profiles for select to authenticated
  using (
    coalesce(show_in_community, true)
    or id = auth.uid()
    or public.is_owner()
    or exists (
      select 1 from public.friendships f
      where (f.user_id = auth.uid() and f.friend_id = profiles.id)
         or (f.friend_id = auth.uid() and f.user_id = profiles.id)
    )
  );

-- كل واحد بيعدّل ملفه هو. مفيش حد يعدّل ملف حد تاني غير صاحب المعرّف.
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "Admins manage profiles" on public.profiles;
drop policy if exists "owner manages profiles" on public.profiles;
create policy "owner manages profiles" on public.profiles for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- ── 3) التشجيع بين الأصدقاء ─────────────────────────────────────────
create table if not exists public.friend_nudges (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references public.profiles(id) on delete cascade,
  to_user uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
create index if not exists friend_nudges_to_idx on public.friend_nudges (to_user, created_at desc);
grant select, insert, update on public.friend_nudges to authenticated;
grant all on public.friend_nudges to service_role;
alter table public.friend_nudges enable row level security;

drop policy if exists "read nudges to me" on public.friend_nudges;
create policy "read nudges to me" on public.friend_nudges for select to authenticated
  using (to_user = auth.uid() or from_user = auth.uid() or public.is_owner());
drop policy if exists "send nudge as me" on public.friend_nudges;
create policy "send nudge as me" on public.friend_nudges for insert to authenticated
  with check (from_user = auth.uid());
drop policy if exists "mark my nudges seen" on public.friend_nudges;
create policy "mark my nudges seen" on public.friend_nudges for update to authenticated
  using (to_user = auth.uid()) with check (to_user = auth.uid());

-- ── 3ب) الأرقام اليومية والأسبوعية + الختمة الجماعية ─────────────────
-- صلاة اليوم وآخر يوم صلّى فيه: بيخلّوا الأصحاب يعرفوا مين سلسلته على وشك تكسر.
alter table public.profiles add column if not exists prayers_today smallint not null default 0;
alter table public.profiles add column if not exists last_prayer_date date;

-- أرقام الأسبوع لكل واحد: صف واحد لكل مستخدم لكل أسبوع.
-- الأسبوع بيبدأ السبت ٠٠:٠٠ بالتوقيت المحلي (الحساب في التطبيق).
create table if not exists public.weekly_scores (
  user_id uuid not null references public.profiles(id) on delete cascade,
  week_start date not null,
  prayers int not null default 0,
  azkar int not null default 0,
  points int not null default 0,
  streak_best int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, week_start)
);
create index if not exists weekly_scores_week_idx on public.weekly_scores (week_start, prayers desc);
grant select, insert, update on public.weekly_scores to authenticated;
grant all on public.weekly_scores to service_role;
alter table public.weekly_scores enable row level security;

drop policy if exists "read weekly scores of me and my friends" on public.weekly_scores;
create policy "read weekly scores of me and my friends" on public.weekly_scores for select to authenticated
  using (
    user_id = auth.uid()
    or public.is_owner()
    or exists (
      select 1 from public.friendships f
      where (f.user_id = auth.uid() and f.friend_id = weekly_scores.user_id)
         or (f.friend_id = auth.uid() and f.user_id = weekly_scores.user_id)
    )
  );

drop policy if exists "write my weekly score" on public.weekly_scores;
create policy "write my weekly score" on public.weekly_scores for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists "update my weekly score" on public.weekly_scores;
create policy "update my weekly score" on public.weekly_scores for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ── 3ج) ختمة القرآن الجماعية ────────────────────────────────────────
create table if not exists public.khatmas (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'ختمة أصحابي',
  total_juz smallint not null default 30 check (total_juz between 1 and 30),
  join_code text not null unique,
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.khatma_members (
  khatma_id uuid not null references public.khatmas(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (khatma_id, user_id)
);

create table if not exists public.khatma_claims (
  khatma_id uuid not null references public.khatmas(id) on delete cascade,
  juz smallint not null check (juz between 1 and 30),
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'claimed' check (status in ('claimed', 'done')),
  claimed_at timestamptz not null default now(),
  done_at timestamptz,
  primary key (khatma_id, juz)
);
create index if not exists khatma_claims_user_idx on public.khatma_claims (user_id);

grant select, insert, update, delete on public.khatmas to authenticated;
grant select, insert, delete on public.khatma_members to authenticated;
grant select, insert, update, delete on public.khatma_claims to authenticated;
grant all on public.khatmas, public.khatma_members, public.khatma_claims to service_role;
alter table public.khatmas enable row level security;
alter table public.khatma_members enable row level security;
alter table public.khatma_claims enable row level security;

-- العضوية من غير لفّة على نفسها: الدالة بتقرأ الجداول بصلاحية صاحبها.
create or replace function public.is_khatma_member(k uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.khatma_members m where m.khatma_id = k and m.user_id = auth.uid())
      or exists (select 1 from public.khatmas kk where kk.id = k and kk.created_by = auth.uid());
$$;

drop policy if exists "members read their khatma" on public.khatmas;
create policy "members read their khatma" on public.khatmas for select to authenticated
  using (public.is_khatma_member(id) or public.is_owner());
drop policy if exists "create own khatma" on public.khatmas;
create policy "create own khatma" on public.khatmas for insert to authenticated
  with check (created_by = auth.uid());
drop policy if exists "members finish their khatma" on public.khatmas;
create policy "members finish their khatma" on public.khatmas for update to authenticated
  using (public.is_khatma_member(id)) with check (public.is_khatma_member(id));

drop policy if exists "members read the member list" on public.khatma_members;
create policy "members read the member list" on public.khatma_members for select to authenticated
  using (public.is_khatma_member(khatma_id) or user_id = auth.uid());
drop policy if exists "join as me" on public.khatma_members;
create policy "join as me" on public.khatma_members for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "members read claims" on public.khatma_claims;
create policy "members read claims" on public.khatma_claims for select to authenticated
  using (public.is_khatma_member(khatma_id));
drop policy if exists "claim as me" on public.khatma_claims;
create policy "claim as me" on public.khatma_claims for insert to authenticated
  with check (user_id = auth.uid() and public.is_khatma_member(khatma_id));
drop policy if exists "finish my claim" on public.khatma_claims;
create policy "finish my claim" on public.khatma_claims for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "release my claim" on public.khatma_claims;
create policy "release my claim" on public.khatma_claims for delete to authenticated
  using (user_id = auth.uid());

-- الانضمام بالكود: من غير ما حد يقدر يقرأ ختمات مش من أعضائها.
create or replace function public.join_khatma(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare k uuid;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  select id into k from public.khatmas where upper(join_code) = upper(trim(code)) limit 1;
  if k is null then
    raise exception 'khatma not found';
  end if;
  insert into public.khatma_members (khatma_id, user_id) values (k, auth.uid())
  on conflict do nothing;
  return k;
end;
$$;
grant execute on function public.join_khatma(text) to authenticated;

-- ── 3د) اشتراكات الإشعارات + سجل الإرسال ────────────────────────────
-- التطبيق بيسجّل الاشتراك هنا مباشرة، والـ Edge Function بتقرأ منه.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  timezone text not null default 'Africa/Cairo',
  latitude double precision,
  longitude double precision,
  calc_method int not null default 5,
  reminder_minutes int not null default 15,
  athan_enabled boolean not null default true,
  language text not null default 'ar',
  prefs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
alter table public.push_subscriptions enable row level security;

drop policy if exists "manage my push subscriptions" on public.push_subscriptions;
create policy "manage my push subscriptions" on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- سجل الإرسال: بيمنع تكرار نفس الإشعار مرتين في نفس اليوم.
create table if not exists public.push_sends (
  id bigserial primary key,
  subscription_id uuid not null references public.push_subscriptions(id) on delete cascade,
  kind text not null,
  ref text not null,
  sent_date date not null,
  created_at timestamptz not null default now(),
  unique (subscription_id, kind, ref, sent_date)
);
grant select, insert, delete on public.push_sends to authenticated;
grant all on public.push_sends to service_role;
alter table public.push_sends enable row level security;

drop policy if exists "owner reads push log" on public.push_sends;
create policy "owner reads push log" on public.push_sends for select to authenticated
  using (public.is_owner());
-- ── 4) التحديات: المقياس والجائزة، والكتابة لصاحب المعرّف بس ─────────
alter table public.challenges add column if not exists metric text not null default 'weekly_prayers';
alter table public.challenges add column if not exists prize text;

drop policy if exists "admin manage challenges" on public.challenges;
drop policy if exists "owner manages challenges" on public.challenges;
create policy "owner manages challenges" on public.challenges for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- ── 5) الحديقة: صاحبها أو صاحب المعرّف ──────────────────────────────
drop policy if exists "admin manages any garden" on public.gardens;
drop policy if exists "owner manages any garden" on public.gardens;
create policy "owner manages any garden" on public.gardens for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- ── 6) الاقتراحات: المراجعة لصاحب المعرّف بس ────────────────────────
drop policy if exists "owner reviews suggestions" on public.suggestions;
create policy "owner reviews suggestions" on public.suggestions for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- ── 7) الأدوار: مفيش أي كتابة من التطبيق خالص ───────────────────────
-- الدور بيتدار من SQL بس. أي محاولة من المتصفح تفشل.
grant select on public.user_roles to authenticated;
drop policy if exists "admin manage roles" on public.user_roles;
drop policy if exists "users read own roles" on public.user_roles;
create policy "users read own roles" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_owner());
revoke insert, update, delete on public.user_roles from authenticated;

-- ── 8) إغلاق باب الأدمن المفتوح عند التسجيل ─────────────────────────
-- النسخة القديمة من الدالة دي كانت بتمنح دور admin تلقائياً لأي حساب
-- اسمه 'admin' أو 'eyad#2011@e' أو 'eyadmohammed'. هنا بقى كل حساب
-- جديد بياخد 'user' وبس، مفيش أي منح تلقائي.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  raw_uname text;
  uname text;
  candidate text;
  n int := 0;
begin
  raw_uname := coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1), 'user');
  uname := lower(regexp_replace(raw_uname, '[^a-z0-9_\.]', '', 'g'));
  if uname is null or length(uname) < 3 then
    uname := 'user' || substr(new.id::text, 1, 8);
  end if;
  candidate := uname;
  while exists (select 1 from public.profiles where username = candidate) loop
    n := n + 1;
    candidate := uname || n::text;
    if n > 50 then
      candidate := uname || substr(md5(random()::text), 1, 6);
      exit;
    end if;
  end loop;
  begin
    insert into public.profiles (id, username, invite_code)
    values (new.id, candidate, public.gen_invite_code())
    on conflict (id) do nothing;
  exception when others then
    raise warning 'profile insert failed for %: %', new.id, sqlerrm;
  end;
  begin
    insert into public.user_roles (user_id, role) values (new.id, 'user')
    on conflict do nothing;
  exception when others then
    raise warning 'role insert failed for %: %', new.id, sqlerrm;
  end;
  return new;
end;
$function$;

-- ── 9) تأكيد بعد التشغيل (اختياري، للاطمئنان) ───────────────────────
-- select * from public.app_owner;
-- select ur.user_id, p.username, ur.role
--   from public.user_roles ur left join public.profiles p on p.id = ur.user_id
--   where ur.role = 'admin';
