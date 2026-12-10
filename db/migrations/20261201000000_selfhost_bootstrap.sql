-- Self-hosted bootstrap (runs first). Recreates the small part of Supabase the other migrations rely on,
-- so they run unchanged on plain PostgreSQL:
--   * roles anon / authenticated / service_role (NOLOGIN); the app's login role is a member of the first two
--     and switches with SET LOCAL ROLE per request, so row-level security applies exactly as before;
--   * auth.uid() / auth.role(), read from transaction-local settings the app sets;
--   * auth.users plus sessions and one-time codes for email sign-in;
--   * a storage schema stub (files live on disk; these tables only keep the old policies valid).

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;

create extension if not exists pgcrypto;

create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now(),
  last_sign_in_at timestamptz
);
-- Only a SHA-256 of the session token is stored; the token itself lives in the browser cookie.
create table if not exists auth.sessions (
  token_hash text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on auth.sessions (user_id);
create table if not exists auth.otp_codes (
  id bigint generated always as identity primary key,
  email text not null,
  code_hash text not null,
  attempts int not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists otp_email_idx on auth.otp_codes (email, created_at desc);

create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.uid', true), '')::uuid
$$;
create or replace function auth.role() returns text language sql stable as $$
  select coalesce(nullif(current_setting('request.role', true), ''), 'service_role')
$$;

create schema if not exists storage;
create table if not exists storage.buckets (id text primary key, name text, public boolean default false);
create table if not exists storage.objects (bucket_id text, name text);
alter table storage.objects enable row level security;
create or replace function storage.foldername(name text) returns text[] language sql immutable as $$
  select string_to_array(name, '/')
$$;

-- Same defaults as Supabase: the API roles may touch public tables; RLS decides which rows.
grant usage on schema public, auth to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
