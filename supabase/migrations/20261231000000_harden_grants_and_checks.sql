-- Hardening migration: remove excessive table grants (TRUNCATE bypasses RLS),
-- fix default privileges for future postgres-owned tables, enforce HTTPS-only
-- avatar URLs at the DB layer, and add missing FK index on cookie_consents.

revoke truncate, trigger, references, maintain on all tables in schema public from anon, authenticated;

revoke insert, update, delete on public.user_badges from anon, authenticated;
revoke select on public.certifications from anon;

alter default privileges for role postgres in schema public
  revoke truncate, references, trigger, maintain on tables from anon, authenticated;

alter table public.profiles
  drop constraint if exists profiles_avatar_url_https_check;
alter table public.profiles
  add constraint profiles_avatar_url_https_check
  check (avatar_url is null or (length(avatar_url) <= 2048 and avatar_url ~ '^https://'));

create index if not exists cookie_consents_user_id_idx
  on public.cookie_consents (user_id);
