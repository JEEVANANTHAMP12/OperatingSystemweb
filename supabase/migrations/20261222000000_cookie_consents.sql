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

revoke all on public.cookie_consents from public, anon, authenticated;
grant select, insert, update, delete on public.cookie_consents to service_role;
alter table public.cookie_consents enable row level security;
