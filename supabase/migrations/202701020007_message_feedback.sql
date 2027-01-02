-- Candidate feedback is stored separately from assistant message content.
-- Users can read and create only their own feedback; they cannot alter or delete it.
create table if not exists public.message_feedback (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating in (-1, 1)),
  created_at timestamptz not null default now(),
  constraint message_feedback_one_per_user unique (message_id, user_id)
);

alter table public.message_feedback enable row level security;
revoke all on table public.message_feedback from anon, authenticated;
grant select, insert on table public.message_feedback to authenticated;

drop policy if exists message_feedback_select_own on public.message_feedback;
create policy message_feedback_select_own
  on public.message_feedback for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists message_feedback_insert_own_assistant
  on public.message_feedback;
create policy message_feedback_insert_own_assistant
  on public.message_feedback for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.messages m
      where m.id = message_id
        and m.user_id = (select auth.uid())
        and m.role = 'assistant'
    )
  );
