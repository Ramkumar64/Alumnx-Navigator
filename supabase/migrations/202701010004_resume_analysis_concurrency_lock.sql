create table if not exists public.resume_analysis_jobs (
  resume_asset_id uuid primary key references public.resume_assets(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'processing' check (status in ('processing','completed','failed')),
  lock_expires_at timestamptz not null default (now() + interval '2 minutes'),
  updated_at timestamptz not null default now()
);

alter table public.resume_analysis_jobs enable row level security;

create policy resume_analysis_jobs_select_own
  on public.resume_analysis_jobs for select to authenticated
  using ((select auth.uid()) = user_id);

create policy resume_analysis_jobs_insert_own
  on public.resume_analysis_jobs for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy resume_analysis_jobs_update_own
  on public.resume_analysis_jobs for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.resume_analysis_jobs to authenticated;

create or replace function public.claim_resume_analysis(p_resume_asset_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  claimed_id uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  insert into public.resume_analysis_jobs (resume_asset_id, user_id, status, lock_expires_at)
  select a.id, auth.uid(), 'processing', now() + interval '2 minutes'
  from public.resume_assets a
  where a.id = p_resume_asset_id and a.user_id = auth.uid()
  on conflict (resume_asset_id) do update
    set status = 'processing',
        lock_expires_at = now() + interval '2 minutes',
        updated_at = now()
    where public.resume_analysis_jobs.user_id = auth.uid()
      and (public.resume_analysis_jobs.status = 'failed'
        or public.resume_analysis_jobs.lock_expires_at < now())
  returning resume_asset_id into claimed_id;

  return claimed_id is not null;
end;
$$;

revoke execute on function public.claim_resume_analysis(uuid) from public, anon;
grant execute on function public.claim_resume_analysis(uuid) to authenticated;
