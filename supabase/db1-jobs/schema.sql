-- ============================================================
-- GuideNX Recruit — DATABASE 1: JOBS DB (Complete Setup)
-- Paste & run this entire file ONCE in Supabase Project #1
-- (SQL Editor). Completely separate from Applications/Resumes DB.
-- ============================================================

create extension if not exists pgcrypto;
create extension if not exists citext;

-- ---------- Enums ----------
do $$ begin
  create type public.job_status as enum ('draft', 'open', 'closed', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.employment_type as enum ('Full-Time', 'Part-Time', 'Contract', 'Interim');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.work_mode as enum ('onsite', 'hybrid', 'remote');
exception when duplicate_object then null; end $$;

-- ---------- updated_at trigger ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- Admin Users (only people allowed to add/edit/remove positions) ----------
create table if not exists public.admin_users (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        citext not null unique,
  display_name text   not null default 'Admin',
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

drop trigger if exists admin_users_updated_at on public.admin_users;
create trigger admin_users_updated_at before update on public.admin_users
  for each row execute function public.set_updated_at();

-- ---------- Jobs Table (16 exact industries, consistent Full-Time etc.) ----------
create sequence if not exists public.job_ref_seq start with 2410;

create table if not exists public.jobs (
  id               uuid primary key default gen_random_uuid(),
  reference_code   text not null unique
                     default ('GNX-' || nextval('public.job_ref_seq')),
  slug             text not null unique,
  title            text not null check (char_length(title) between 3 and 160),
  sectors          text[] not null check (
                     cardinality(sectors) between 1 and 4
                     and sectors <@ array[
                       'Aerospace & Defence',
                       'Automotive & Auto Components',
                       'Banking & Insurance',
                       'Chemicals, Glass & Paints',
                       'Consumer Products & FMCG',
                       'Healthcare, Pharma & Life Sciences',
                       'Education & Universities',
                       'Engineering & Manufacturing',
                       'Logistics & Supply Chain',
                       'Media & Entertainment',
                       'Metals, Minerals & Mining',
                       'Oil, Gas & Petrochemicals',
                       'IT & Software Services',
                       'Construction & Infrastructure',
                       'Professional Services',
                       'Retail & E-Commerce'
                     ]::text[]
                   ),
  location         text not null,
  work_mode        public.work_mode not null default 'onsite',
  employment_type  public.employment_type not null default 'Full-Time',
  experience_label text not null default '',
  summary          text not null check (char_length(summary) between 10 and 600),
  description      text not null,
  requirements     text default '',
  is_featured      boolean not null default false,
  status           public.job_status not null default 'open',
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists jobs_public_idx  on public.jobs (status, created_at desc) where status = 'open';
create index if not exists jobs_sectors_idx on public.jobs using gin (sectors);

drop trigger if exists jobs_updated_at on public.jobs;
create trigger jobs_updated_at before update on public.jobs
  for each row execute function public.set_updated_at();

-- ---------- Helper & Row Level Security ----------
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_users
    where id = auth.uid() and is_active = true
  );
$$;

alter table public.admin_users enable row level security;
alter table public.jobs        enable row level security;

-- Public read-only view for live open positions (no drafts/closed roles leaked)
create or replace view public.public_jobs
with (security_invoker = true) as
select
  id,
  reference_code,
  slug,
  title,
  sectors,
  location,
  work_mode,
  employment_type,
  experience_label,
  summary,
  description,
  requirements,
  is_featured,
  published_at
from public.jobs
where status = 'open';

grant usage on schema public to anon, authenticated;
grant select on public.jobs to anon, authenticated;
grant insert, update, delete on public.jobs to authenticated;
grant select on public.admin_users to authenticated;
grant usage, select on sequence public.job_ref_seq to authenticated;
grant select on public.public_jobs to anon, authenticated;

drop policy if exists "public can read open jobs" on public.jobs;
create policy "public can read open jobs"
  on public.jobs for select to anon, authenticated
  using (status = 'open');

drop policy if exists "admins manage jobs" on public.jobs;
create policy "admins manage jobs"
  on public.jobs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins read own row" on public.admin_users;
create policy "admins read own row"
  on public.admin_users for select to authenticated
  using (id = auth.uid());
