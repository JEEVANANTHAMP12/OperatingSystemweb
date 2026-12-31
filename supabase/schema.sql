-- OS Learn — Supabase schema
-- Run this file in the Supabase SQL editor (or with `supabase db push`)
-- before running `npm run db:seed`.
--
-- The Express API reads curriculum data with the anon key and writes curriculum
-- changes with the service-role key (which bypasses RLS). Authenticated users
-- read and write their own progress through a token-scoped Supabase client, so
-- the RLS policies below are the final authorization boundary.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Updated-at helper
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text check (avatar_url is null or (length(avatar_url) <= 2048 and avatar_url ~ '^https://')),
  welcome_email_sent_at timestamptz,
  progress_started_email_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cookie_consents (
  visitor_id text primary key
    check (length(visitor_id) between 8 and 120),
  user_id uuid references auth.users (id) on delete set null,
  essential boolean not null default true check (essential),
  preferences boolean not null,
  analytics boolean not null,
  action text not null
    check (action in ('accept_all', 'reject_non_essential', 'custom')),
  policy_version text not null default '2026-12',
  updated_at timestamptz not null default now()
);

create index if not exists cookie_consents_updated_at_idx
  on public.cookie_consents (updated_at desc);

create index if not exists cookie_consents_user_id_idx
  on public.cookie_consents (user_id);

create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  -- "order" is a reserved keyword in PostgreSQL, so it must stay quoted.
  "order" integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules (id) on delete cascade,
  title text not null,
  slug text not null unique,
  content text not null default '',
  description text not null default '',
  duration text not null default '10 min',
  level text not null default 'Beginner',
  "order" integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint progress_user_id_lesson_id_key unique (user_id, lesson_id)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists modules_order_idx
  on public.modules ("order");

create index if not exists lessons_module_id_order_idx
  on public.lessons (module_id, "order");

create index if not exists progress_user_id_idx
  on public.progress (user_id);

create index if not exists progress_lesson_id_idx
  on public.progress (lesson_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists modules_set_updated_at on public.modules;
create trigger modules_set_updated_at
  before update on public.modules
  for each row execute function public.set_updated_at();

drop trigger if exists lessons_set_updated_at on public.lessons;
create trigger lessons_set_updated_at
  before update on public.lessons
  for each row execute function public.set_updated_at();

drop trigger if exists progress_set_updated_at on public.progress;
create trigger progress_set_updated_at
  before update on public.progress
  for each row execute function public.set_updated_at();

-- Create a profile row whenever someone signs up through Supabase Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(
      nullif(new.raw_user_meta_data ->> 'avatar_url', ''),
      nullif(new.raw_user_meta_data ->> 'picture', '')
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Backfill profiles for users who existed before this schema was applied.
insert into public.profiles (id, full_name, avatar_url)
select
  users.id,
  coalesce(
    nullif(users.raw_user_meta_data ->> 'full_name', ''),
    nullif(users.raw_user_meta_data ->> 'name', ''),
    split_part(coalesce(users.email, ''), '@', 1)
  ),
  coalesce(
    nullif(users.raw_user_meta_data ->> 'avatar_url', ''),
    nullif(users.raw_user_meta_data ->> 'picture', '')
  )
from auth.users as users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Grants + Row Level Security
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;
grant select on public.modules, public.lessons to anon, authenticated;
grant select, insert, update, delete on public.modules to service_role;
grant select, insert, update, delete on public.lessons to service_role;
grant select on public.profiles to authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles to service_role;
revoke all on public.cookie_consents from public, anon, authenticated;
grant select, insert, update, delete on public.cookie_consents to service_role;
grant select on public.progress to authenticated;
grant select, insert, update, delete on public.progress to service_role;

alter table public.profiles enable row level security;
alter table public.cookie_consents enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.progress enable row level security;

drop policy if exists "Profiles are viewable by their owner" on public.profiles;
create policy "Profiles are viewable by their owner"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Profiles are editable by their owner" on public.profiles;
create policy "Profiles are editable by their owner"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Curriculum modules are publicly readable" on public.modules;
create policy "Curriculum modules are publicly readable"
  on public.modules for select
  using (true);

drop policy if exists "Lessons are publicly readable" on public.lessons;
create policy "Lessons are publicly readable"
  on public.lessons for select
  using (true);

drop policy if exists "Users can view their own progress" on public.progress;
create policy "Users can view their own progress"
  on public.progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own progress" on public.progress;
drop policy if exists "Users can update their own progress" on public.progress;
drop policy if exists "Users can delete their own progress" on public.progress;

-- ---------------------------------------------------------------------------
-- Challenge tables (freeCodeCamp-style interactive challenges)
-- ---------------------------------------------------------------------------

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  module_id uuid references public.modules (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete cascade,
  title text not null,
  description text not null,
  type text not null check (type in ('terminal', 'code', 'quiz', 'simulation')),
  instructions text not null,
  starter_code text,
  solution text,
  test_cases jsonb not null default '[]',
  order_index integer not null default 0,
  xp_points integer not null default 10,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_challenge_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  completed boolean not null default false,
  attempts integer not null default 0,
  time_spent integer not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_challenge_progress_user_id_challenge_id_key unique (user_id, challenge_id)
);

create table if not exists public.certifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  module_id uuid not null references public.modules (id) on delete cascade,
  certificate_code text unique not null,
  issued_at timestamptz not null default now(),
  constraint certifications_user_id_module_id_key unique (user_id, module_id)
);

create table if not exists public.badges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null,
  icon text not null,
  criteria jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_id uuid not null references public.badges (id) on delete cascade,
  earned_at timestamptz not null default now(),
  constraint user_badges_user_id_badge_id_key unique (user_id, badge_id)
);

-- ---------------------------------------------------------------------------
-- Indexes for new tables
-- ---------------------------------------------------------------------------

create index if not exists challenges_module_id_idx on public.challenges (module_id);
create index if not exists challenges_lesson_id_idx on public.challenges (lesson_id);
create index if not exists user_challenge_progress_user_id_idx on public.user_challenge_progress (user_id);
create index if not exists user_challenge_progress_challenge_id_idx on public.user_challenge_progress (challenge_id);
create index if not exists certifications_user_id_idx on public.certifications (user_id);
create index if not exists certifications_module_id_idx on public.certifications (module_id);
create index if not exists user_badges_user_id_idx on public.user_badges (user_id);
create index if not exists progress_user_completed_idx
  on public.progress (user_id, completed_at desc)
  where completed = true;
create index if not exists user_challenge_progress_user_completed_idx
  on public.user_challenge_progress (user_id, completed_at desc)
  where completed = true;

-- ---------------------------------------------------------------------------
-- Triggers for new tables
-- ---------------------------------------------------------------------------

drop trigger if exists challenges_set_updated_at on public.challenges;
create trigger challenges_set_updated_at
  before update on public.challenges
  for each row execute function public.set_updated_at();

drop trigger if exists user_challenge_progress_set_updated_at on public.user_challenge_progress;
create trigger user_challenge_progress_set_updated_at
  before update on public.user_challenge_progress
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Grants + RLS for new tables
-- ---------------------------------------------------------------------------

revoke select on public.challenges from anon, authenticated;
grant select (
  id,
  slug,
  module_id,
  lesson_id,
  title,
  description,
  type,
  instructions,
  starter_code,
  order_index,
  xp_points,
  created_at,
  updated_at
) on public.challenges to anon, authenticated;
grant select, insert, update, delete on public.challenges to service_role;
grant select on public.user_challenge_progress to authenticated;
grant select, insert, update, delete on public.user_challenge_progress to service_role;
grant select on public.certifications to authenticated;
grant select, insert, update, delete on public.certifications to service_role;
grant select on public.badges to anon, authenticated;
grant select, insert, update, delete on public.badges to service_role;
grant select on public.user_badges to authenticated;
grant select, insert, update, delete on public.user_badges to service_role;

alter table public.challenges enable row level security;
alter table public.user_challenge_progress enable row level security;
alter table public.certifications enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;

drop policy if exists "Challenges are publicly readable" on public.challenges;
create policy "Challenges are publicly readable"
  on public.challenges for select
  using (true);

drop policy if exists "Users can view their own challenge progress" on public.user_challenge_progress;
create policy "Users can view their own challenge progress"
  on public.user_challenge_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own challenge progress" on public.user_challenge_progress;
drop policy if exists "Users can update their own challenge progress" on public.user_challenge_progress;

drop policy if exists "Users can view their own certifications" on public.certifications;
create policy "Users can view their own certifications"
  on public.certifications for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Certifications are publicly readable" on public.certifications;

drop policy if exists "Badges are publicly readable" on public.badges;
create policy "Badges are publicly readable"
  on public.badges for select
  using (true);

drop policy if exists "Users can view their own badges" on public.user_badges;
create policy "Users can view their own badges"
  on public.user_badges for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own badges" on public.user_badges;

revoke truncate, trigger, references, maintain on all tables in schema public from anon, authenticated;
revoke insert, update, delete on public.user_badges from anon, authenticated;
revoke select on public.certifications from anon;

alter default privileges for role postgres in schema public
  revoke truncate, references, trigger, maintain on tables from anon, authenticated;
