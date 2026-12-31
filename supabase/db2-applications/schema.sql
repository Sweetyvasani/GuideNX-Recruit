-- ============================================================
-- GuideNX Recruit — DATABASE 2: APPLICATIONS & RESUMES DB
-- Paste & run this entire file ONCE in Supabase Project #2
-- (SQL Editor). Completely separate from the Jobs DB!
-- Stores:
--   1. Job Applications (Apply Now)  — stores job_reference & job_title
--   2. Resume Uploads (Drop Your CV) — job_reference & job_title are NULL
--   3. Private CV file storage bucket (`candidate-cvs`, 10 MB PDF/DOC/DOCX)
--   4. Optional hiring inquiries & email outbox
-- ============================================================

create extension if not exists pgcrypto;
create extension if not exists citext;

-- ---------- Candidates (deduped by email) ----------
create table if not exists public.candidates (
  id               uuid primary key default gen_random_uuid(),
  full_name        text not null check (char_length(full_name) between 2 and 120),
  email            citext not null unique,
  phone            text,
  current_title    text,
  experience_years numeric(4,1) check (experience_years is null or experience_years between 0 and 60),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------- Applications & Talent Pool Resumes ----------
-- NO foreign key to Jobs DB (separate Supabase project!)
create table if not exists public.applications (
  id               uuid primary key default gen_random_uuid(),
  candidate_id     uuid not null references public.candidates(id) on delete cascade,
  source           text not null default 'talent_pool'
                     check (source in ('talent_pool', 'job_application')),
  job_reference    text,    -- e.g. 'GNX-2401' (null for Drop Your CV)
  job_title        text,    -- e.g. 'Plant Head' (null for Drop Your CV)
  status           text not null default 'pending_upload'
                     check (status in ('pending_upload', 'new', 'synced_recruitpro')),
  cv_file_path     text,
  cv_original_name text,
  cv_mime_type     text check (cv_mime_type is null or cv_mime_type in (
                     'application/pdf',
                     'application/msword',
                     'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                   )),
  cv_size_bytes    bigint check (cv_size_bytes is null or cv_size_bytes between 1 and 10485760),
  consent_at       timestamptz,
  consent_version  text,
  submitted_ip     inet,
  user_agent       text,
  synced_at        timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists applications_created_idx on public.applications (created_at desc);
create index if not exists applications_source_idx  on public.applications (source, created_at desc);
create index if not exists applications_jobref_idx  on public.applications (job_reference);

-- Prevent duplicate active application for the exact same role by same email
create unique index if not exists applications_one_per_role_idx
  on public.applications (candidate_id, job_reference)
  where job_reference is not null;

-- ---------- Hiring Inquiries / Psychometric Early Access ----------
create table if not exists public.hiring_inquiries (
  id              uuid primary key default gen_random_uuid(),
  inquiry_type    text not null default 'general'
                    check (inquiry_type in ('general', 'psychometric_early_access')),
  name            text not null,
  company         text,
  email           citext not null,
  phone           text,
  role_title      text,
  message         text,
  status          text not null default 'new',
  source_page     text,
  consent_at      timestamptz,
  consent_version text,
  submitted_ip    inet,
  created_at      timestamptz not null default now()
);

-- ---------- Email Outbox (tracks Resend notifications to hr@guidenx.com) ----------
create table if not exists public.email_outbox (
  id                     uuid primary key default gen_random_uuid(),
  template               text not null,
  to_email               citext not null,
  reply_to               citext,
  subject                text not null,
  payload                jsonb not null default '{}'::jsonb,
  status                 text not null default 'queued'
                           check (status in ('queued', 'sent', 'failed')),
  provider_id            text,
  error                  text,
  attempts               int not null default 0,
  related_application_id uuid references public.applications(id) on delete set null,
  related_inquiry_id     uuid references public.hiring_inquiries(id) on delete set null,
  created_at             timestamptz not null default now(),
  sent_at                timestamptz
);

-- ---------- Rate Limiting ----------
create table if not exists public.rate_limits (
  bucket_key   text not null,
  window_start timestamptz not null,
  hit_count    int not null default 1,
  primary key (bucket_key, window_start)
);

create or replace function public.check_rate_limit(
  p_key text,
  p_limit int,
  p_window_seconds int
)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_window timestamptz;
  v_count  int;
begin
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into public.rate_limits (bucket_key, window_start, hit_count)
  values (p_key, v_window, 1)
  on conflict (bucket_key, window_start)
  do update set hit_count = public.rate_limits.hit_count + 1
  returning hit_count into v_count;
  return v_count <= p_limit;
end;
$$;

-- ---------- Row Level Security (ZERO public read or write!) ----------
-- All writes go ONLY through Edge Functions (service role).
alter table public.candidates       enable row level security;
alter table public.applications     enable row level security;
alter table public.hiring_inquiries enable row level security;
alter table public.email_outbox     enable row level security;
alter table public.rate_limits      enable row level security;

-- ---------- Private CV Storage Bucket (10 MB, PDF / DOC / DOCX only) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'candidate-cvs',
  'candidate-cvs',
  false,
  10485760,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
