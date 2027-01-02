alter table public.profiles
  add column if not exists resume_analysis jsonb not null default '{}'::jsonb;

comment on column public.profiles.resume_analysis is
  'Structured resume-derived analysis with evidence and uncertainty; source is the user-owned resume.';
