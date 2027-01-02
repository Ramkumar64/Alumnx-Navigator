-- Durable per-user API limits. The table is intentionally inaccessible to API roles;
-- authenticated callers can only consume a bounded bucket through the RPC.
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
drop policy if exists api_rate_limits_deny_direct_access on public.api_rate_limits;
create policy api_rate_limits_deny_direct_access on public.api_rate_limits
  for all to anon, authenticated using (false) with check (false);

create or replace function public.consume_api_rate_limit(
  p_action text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_window_start timestamptz;
  v_count integer;
begin
  if v_user_id is null then
    raise exception 'authentication required';
  end if;
  if p_action is null or p_action not in ('assistant', 'job_search')
     or p_limit < 1 or p_limit > 120
     or p_window_seconds < 10 or p_window_seconds > 3600 then
    raise exception 'invalid rate limit configuration';
  end if;

  v_window_start := to_timestamp(
    floor(extract(epoch from clock_timestamp()) / p_window_seconds) * p_window_seconds
  );

  insert into public.api_rate_limits(user_id, action, window_start, request_count)
  values (v_user_id, p_action, v_window_start, 1)
  on conflict (user_id, action, window_start) do update
    set request_count = public.api_rate_limits.request_count + 1,
        updated_at = clock_timestamp()
    where public.api_rate_limits.request_count < p_limit
  returning request_count into v_count;

  return found;
end;
$$;

revoke all on function public.consume_api_rate_limit(text, integer, integer) from public, anon;
grant execute on function public.consume_api_rate_limit(text, integer, integer) to authenticated;
