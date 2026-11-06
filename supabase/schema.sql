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
