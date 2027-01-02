-- Persist the evidence metadata displayed with each assistant answer so history
-- remains auditable after refresh. The JSON is user-owned through messages RLS.
alter table public.messages
  add column if not exists sources jsonb not null default '[]'::jsonb,
  add column if not exists evidence_sufficient boolean not null default false;

alter table public.messages
  drop constraint if exists messages_sources_is_array;

alter table public.messages
  add constraint messages_sources_is_array
  check (jsonb_typeof(sources) = 'array');
