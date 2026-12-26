-- ============================================================================
-- PowerBot: Supabase Auth, Protected Routes & RLS Schema
-- Applied to Supabase Project: hjahhvxrursaichuybau (PowerBot)
-- ============================================================================

-- 1. Private schema for internal Auth auto-confirmation trigger (not exposed to Data API)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.handle_auto_confirm_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.email_confirmed_at := coalesce(new.email_confirmed_at, now());
  return new;
end;
$$;

revoke all on function private.handle_auto_confirm_user() from public, anon, authenticated;

create trigger trg_auto_confirm_user
  before insert on auth.users
  for each row
  execute function private.handle_auto_confirm_user();

-- 2. Kid Profiles Table tied to auth.users(id) with strict RLS
create table if not exists public.kid_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  nickname text not null unique,
  avatar_emoji text not null default '🦊',
  avatar_bg text not null default 'from-amber-400 to-orange-500',
  total_xp integer not null default 0,
  total_points integer not null default 0,
  current_week_key text not null default '',
  weekly_xp integer not null default 0,
  weekly_study_seconds integer not null default 0,
  weekly_questions_correct integer not null default 0,
  weekly_questions_played integer not null default 0,
  best_streak integer not null default 0,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_kid_profiles_weekly_xp
  on public.kid_profiles (current_week_key, weekly_xp desc);

alter table public.kid_profiles enable row level security;

grant select on public.kid_profiles to anon, authenticated;
grant insert, update, delete on public.kid_profiles to authenticated;

create policy "Leaderboard profiles are viewable by everyone"
  on public.kid_profiles
  for select
  to anon, authenticated
  using (true);

create policy "Users can insert their own kid profile"
  on public.kid_profiles
  for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Users can update their own kid profile"
  on public.kid_profiles
  for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

create policy "Users can delete their own kid profile"
  on public.kid_profiles
  for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

-- 3. Custom Questions Table for Protected Parent/Coach Studio
create table if not exists public.custom_questions (
  id text primary key,
  created_by uuid not null references auth.users(id) on delete cascade,
  subject_id text not null,
  category text not null,
  question text not null,
  clues jsonb,
  answer text not null,
  acceptable jsonb not null default '[]'::jsonb,
  explainer jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_custom_questions_created_by on public.custom_questions (created_by);
create index if not exists idx_custom_questions_subject_id on public.custom_questions (subject_id);

alter table public.custom_questions enable row level security;

grant select on public.custom_questions to anon, authenticated;
grant insert, update, delete on public.custom_questions to authenticated;

create policy "Custom questions are readable by everyone"
  on public.custom_questions
  for select
  to anon, authenticated
  using (true);

create policy "Coaches can insert their own custom questions"
  on public.custom_questions
  for insert
  to authenticated
  with check ( (select auth.uid()) = created_by );

create policy "Coaches can update their own custom questions"
  on public.custom_questions
  for update
  to authenticated
  using ( (select auth.uid()) = created_by )
  with check ( (select auth.uid()) = created_by );

create policy "Coaches can delete their own custom questions"
  on public.custom_questions
  for delete
  to authenticated
  using ( (select auth.uid()) = created_by );

-- 4. Per-Subject Enrollments & Progress Table (Zembla-style Per-Subject XP & Leaderboards)
create table if not exists public.kid_subject_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid not null references public.kid_profiles(id) on delete cascade,
  subject_id text not null,
  is_enrolled boolean not null default true,
  preferred_clue_style text not null default 'pyramidal',
  total_xp integer not null default 0,
  total_points integer not null default 0,
  current_week_key text not null default '',
  weekly_xp integer not null default 0,
  weekly_study_seconds integer not null default 0,
  weekly_questions_correct integer not null default 0,
  weekly_questions_played integer not null default 0,
  best_streak integer not null default 0,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, subject_id)
);

create index if not exists idx_kid_subject_progress_leaderboard
  on public.kid_subject_progress (subject_id, current_week_key, weekly_xp desc);

create index if not exists idx_kid_subject_progress_profile_id
  on public.kid_subject_progress (profile_id);

alter table public.kid_subject_progress enable row level security;

grant select on public.kid_subject_progress to anon, authenticated;
grant insert, update, delete on public.kid_subject_progress to authenticated;

create policy "Subject leaderboards are viewable by everyone"
  on public.kid_subject_progress
  for select
  to anon, authenticated
  using (true);

create policy "Users can insert their own subject progress"
  on public.kid_subject_progress
  for insert
  to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "Users can update their own subject progress"
  on public.kid_subject_progress
  for update
  to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

create policy "Users can delete their own subject progress"
  on public.kid_subject_progress
  for delete
  to authenticated
  using ( (select auth.uid()) = user_id );

-- 5. School Team Admin & Invited Coach RBAC + Global Program Settings
create table if not exists public.coach_roster (
  email text primary key,
  role text not null default 'coach' check (role in ('admin', 'coach')),
  display_name text not null default '',
  invited_by text,
  created_at timestamptz not null default now()
);

insert into public.coach_roster (email, role, display_name, invited_by)
values ('ankur101@gmail.com', 'admin', 'Program Admin', 'system')
on conflict (email) do update set role = 'admin';

grant usage on schema private to authenticated;

create or replace function private.is_approved_coach()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.coach_roster
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function private.is_program_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.coach_roster
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and role = 'admin'
  );
$$;

alter table public.coach_roster enable row level security;
grant select, insert, update, delete on public.coach_roster to authenticated;

create policy "Coaches can view roster or own invite"
  on public.coach_roster
  for select
  to authenticated
  using (
    lower(email) = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    or (select private.is_approved_coach())
  );

create policy "Admin can insert coach invites"
  on public.coach_roster
  for insert
  to authenticated
  with check ((select private.is_program_admin()));

create policy "Admin can update coach roster"
  on public.coach_roster
  for update
  to authenticated
  using ((select private.is_program_admin()))
  with check ((select private.is_program_admin()));

create policy "Admin can delete coach invites"
  on public.coach_roster
  for delete
  to authenticated
  using ((select private.is_program_admin()));

create table if not exists public.program_settings (
  id integer primary key default 1 check (id = 1),
  program_name text not null default 'School Quiz Team',
  default_reading_speed_wpm integer not null default 165,
  default_answer_timer_seconds integer not null default 7,
  default_clue_style text not null default 'pyramidal' check (default_clue_style in ('pyramidal', 'bronze-only')),
  show_pace_bots boolean not null default true,
  require_join_code boolean not null default false,
  updated_by text,
  updated_at timestamptz not null default now()
);

insert into public.program_settings (id) values (1) on conflict (id) do nothing;

alter table public.program_settings enable row level security;
grant select on public.program_settings to anon, authenticated;
grant insert, update on public.program_settings to authenticated;

create policy "Program settings are readable by everyone"
  on public.program_settings for select to anon, authenticated using (true);
create policy "Admin can insert program settings"
  on public.program_settings for insert to authenticated with check ((select private.is_program_admin()));
create policy "Admin can update program settings"
  on public.program_settings for update to authenticated
  using ((select private.is_program_admin())) with check ((select private.is_program_admin()));

create table if not exists public.program_admin_config (
  id integer primary key default 1 check (id = 1),
  join_code text not null default '',
  updated_by text,
  updated_at timestamptz not null default now()
);

insert into public.program_admin_config (id, join_code) values (1, '') on conflict (id) do nothing;

alter table public.program_admin_config enable row level security;
grant select, insert, update on public.program_admin_config to authenticated;

create policy "Admin can read secret config"
  on public.program_admin_config for select to authenticated using ((select private.is_program_admin()));
create policy "Admin can insert secret config"
  on public.program_admin_config for insert to authenticated with check ((select private.is_program_admin()));
create policy "Admin can update secret config"
  on public.program_admin_config for update to authenticated
  using ((select private.is_program_admin())) with check ((select private.is_program_admin()));

create or replace function public.verify_school_join_code(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when coalesce((select require_join_code from public.program_settings where id = 1), false) = false then true
    when coalesce(trim((select join_code from public.program_admin_config where id = 1)), '') = '' then true
    else lower(trim(coalesce(candidate, ''))) = lower(trim((select join_code from public.program_admin_config where id = 1)))
  end;
$$;

grant execute on function public.verify_school_join_code(text) to anon, authenticated;

-- 6. Daily XP History Ledger & Streak Columns (7-Day Chart, 30-Day Totals, Day Streaks)
create table if not exists public.kid_daily_xp (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid not null references public.kid_profiles(id) on delete cascade,
  date_key date not null,
  xp integer not null default 0 check (xp >= 0),
  study_seconds integer not null default 0 check (study_seconds >= 0),
  questions_played integer not null default 0 check (questions_played >= 0),
  questions_correct integer not null default 0 check (questions_correct >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, date_key)
);

create index if not exists idx_kid_daily_xp_user_date
  on public.kid_daily_xp (user_id, date_key desc);

create index if not exists idx_kid_daily_xp_profile_date
  on public.kid_daily_xp (profile_id, date_key desc);

alter table public.kid_daily_xp enable row level security;

grant select on public.kid_daily_xp to anon, authenticated;
grant insert, update, delete on public.kid_daily_xp to authenticated;

create policy "Daily XP history is viewable by everyone"
  on public.kid_daily_xp for select to anon, authenticated using (true);

create policy "Users can insert their own daily XP"
  on public.kid_daily_xp for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own daily XP"
  on public.kid_daily_xp for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own daily XP"
  on public.kid_daily_xp for delete to authenticated
  using ((select auth.uid()) = user_id);

alter table public.kid_profiles
  add column if not exists day_streak integer not null default 0,
  add column if not exists best_day_streak integer not null default 0,
  add column if not exists monthly_xp integer not null default 0;
