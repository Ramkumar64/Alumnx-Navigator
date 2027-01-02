create table if not exists public.api_rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null check (action in ('assistant', 'job_search')),
  window_start timestamptz not null,
  request_count integer not null check (request_count > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, action, window_start)
);
alter table public.api_rate_limits enable row level security;
revoke all on table public.api_rate_limits from anon, authenticated;

create policy api_rate_limits_select_own on public.api_rate_limits
  for select to authenticated using ((select auth.uid()) = user_id);
create policy api_rate_limits_insert_current_bucket on public.api_rate_limits
  for insert to authenticated with check (
    (select auth.uid()) = user_id and request_count = 1
    and window_start = to_timestamp(floor(extract(epoch from now()) / 60) * 60)
  );
create policy api_rate_limits_update_own on public.api_rate_limits
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update on table public.api_rate_limits to authenticated;

create or replace function public.guard_api_rate_limit_mutation()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare
  v_limit integer;
  v_window_start timestamptz;
begin
  if auth.uid() is null or new.user_id <> auth.uid() then raise exception 'rate limit ownership violation'; end if;
  v_limit := case new.action when 'assistant' then 12 when 'job_search' then 10 else null end;
  if v_limit is null then raise exception 'unsupported rate limit action'; end if;
  v_window_start := to_timestamp(floor(extract(epoch from clock_timestamp()) / 60) * 60);
  if tg_op = 'INSERT' then
    if new.request_count <> 1 or new.window_start <> v_window_start then raise exception 'invalid rate limit bucket'; end if;
  else
    if new.user_id <> old.user_id or new.action <> old.action or new.window_start <> old.window_start
       or new.request_count <> old.request_count + 1 or new.request_count > v_limit then
      raise exception 'invalid rate limit counter update';
    end if;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
revoke all on function public.guard_api_rate_limit_mutation() from public, anon, authenticated;
drop trigger if exists guard_api_rate_limit_mutation on public.api_rate_limits;
create trigger guard_api_rate_limit_mutation before insert or update on public.api_rate_limits
  for each row execute function public.guard_api_rate_limit_mutation();

create or replace function public.consume_api_rate_limit(p_action text,p_limit integer,p_window_seconds integer)
returns boolean language plpgsql security invoker set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_window_start timestamptz;
  v_count integer;
  v_expected_limit integer;
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  v_expected_limit := case p_action when 'assistant' then 12 when 'job_search' then 10 else null end;
  if v_expected_limit is null or p_limit <> v_expected_limit or p_window_seconds <> 60 then
    raise exception 'invalid rate limit configuration';
  end if;
  v_window_start := to_timestamp(floor(extract(epoch from clock_timestamp()) / 60) * 60);
  insert into public.api_rate_limits(user_id,action,window_start,request_count)
  values(v_user_id,p_action,v_window_start,1)
  on conflict(user_id,action,window_start) do update
    set request_count=public.api_rate_limits.request_count+1,updated_at=clock_timestamp()
    where public.api_rate_limits.request_count < v_expected_limit
  returning request_count into v_count;
  return found;
end;
$$;
revoke all on function public.consume_api_rate_limit(text,integer,integer) from public, anon;
grant execute on function public.consume_api_rate_limit(text,integer,integer) to authenticated;
