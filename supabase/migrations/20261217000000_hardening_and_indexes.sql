-- Migration: Lock down direct client writes on progress & user_challenge_progress,
-- add partial completion indexes, and add service_role-only admin aggregate RPCs.

-- 1. Restrict progress & user_challenge_progress to server-side writes (service_role)
revoke insert, update, delete on public.progress from authenticated;
drop policy if exists "Users can insert their own progress" on public.progress;
drop policy if exists "Users can update their own progress" on public.progress;
drop policy if exists "Users can delete their own progress" on public.progress;

revoke insert, update, delete on public.user_challenge_progress from authenticated;
drop policy if exists "Users can insert their own challenge progress" on public.user_challenge_progress;
drop policy if exists "Users can update their own challenge progress" on public.user_challenge_progress;

-- 2. Partial composite indexes for completed lesson/challenge lookups
create index if not exists progress_user_completed_idx
  on public.progress (user_id, completed_at desc)
  where completed = true;

create index if not exists user_challenge_progress_user_completed_idx
  on public.user_challenge_progress (user_id, completed_at desc)
  where completed = true;

-- 3. Service-role-only aggregate RPCs for AdminUsers and AdminAnalytics
create or replace function public.admin_user_progress_counts(target_user_ids uuid[])
returns table (
  user_id uuid,
  lessons_completed bigint,
  challenges_completed bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    u.id as user_id,
    coalesce(p.cnt, 0) as lessons_completed,
    coalesce(c.cnt, 0) as challenges_completed
  from unnest(target_user_ids) as u(id)
  left join lateral (
    select count(*) as cnt
    from public.progress pr
    where pr.user_id = u.id and pr.completed = true
  ) p on true
  left join lateral (
    select count(*) as cnt
    from public.user_challenge_progress ucp
    where ucp.user_id = u.id and ucp.completed = true
  ) c on true;
$$;

revoke execute on function public.admin_user_progress_counts(uuid[]) from public, anon, authenticated;
grant execute on function public.admin_user_progress_counts(uuid[]) to service_role;

create or replace function public.admin_learning_summary()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'progress_rows', (select count(*) from public.progress),
    'lessons_completed', (select count(*) from public.progress where completed = true),
    'learners_with_progress', (select count(distinct user_id) from public.progress),
    'challenges_attempted', (select count(*) from public.user_challenge_progress),
    'challenges_completed', (select count(*) from public.user_challenge_progress where completed = true),
    'certifications', (select count(*) from public.certifications),
    'badges_awarded', (select count(*) from public.user_badges),
    'module_completions', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object('module_id', m.id, 'completed', coalesce(cnt.c, 0))
        )
        from public.modules m
        left join (
          select l.module_id, count(*) as c
          from public.progress p
          join public.lessons l on l.id = p.lesson_id
          where p.completed = true
          group by l.module_id
        ) cnt on cnt.module_id = m.id
      ),
      '[]'::jsonb
    ),
    'recent_activity', coalesce(
      (
        select jsonb_agg(row_to_json(act))
        from (
          select
            p.user_id,
            l.title as lesson_title,
            p.completed_at
          from public.progress p
          join public.lessons l on l.id = p.lesson_id
          where p.completed = true and p.completed_at is not null
          order by p.completed_at desc
          limit 8
        ) act
      ),
      '[]'::jsonb
    )
  );
$$;

revoke execute on function public.admin_learning_summary() from public, anon, authenticated;
grant execute on function public.admin_learning_summary() to service_role;
