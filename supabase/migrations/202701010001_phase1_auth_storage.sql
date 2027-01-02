-- Alumnx Navigator Phase 1 hardening
-- Applied to Supabase project bmvhdcscsujkdzmrneqz on 2027-01-01.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public, pg_catalog
as $$
begin
  insert into public.profiles(user_id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_navigator on auth.users;
create trigger on_auth_user_created_navigator after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = pg_catalog
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare table_name text;
begin
  foreach table_name in array array['profiles','knowledge_sources','conversations','jobs','resume_assets'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', table_name);
  end loop;
end $$;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('private-resumes', 'private-resumes', false, 10485760,
  array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public=false, file_size_limit=10485760,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists resume_storage_read_own on storage.objects;
create policy resume_storage_read_own on storage.objects for select to authenticated
using (bucket_id='private-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists resume_storage_insert_own on storage.objects;
create policy resume_storage_insert_own on storage.objects for insert to authenticated
with check (bucket_id='private-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists resume_storage_update_own on storage.objects;
create policy resume_storage_update_own on storage.objects for update to authenticated
using (bucket_id='private-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check (bucket_id='private-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists resume_storage_delete_own on storage.objects;
create policy resume_storage_delete_own on storage.objects for delete to authenticated
using (bucket_id='private-resumes' and (storage.foldername(name))[1]=(select auth.uid())::text);
