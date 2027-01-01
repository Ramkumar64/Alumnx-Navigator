begin;

create extension if not exists pgtap with schema extensions;

select plan(21);

-- Isolated synthetic identities. The auth trigger creates each user's profile.
insert into auth.users (id, email)
values
  ('11111111-1111-4111-8111-111111111111', 'navigator-rls-owner@test.invalid'),
  ('22222222-2222-4222-8222-222222222222', 'navigator-rls-other@test.invalid');

insert into public.resume_assets (
  id, user_id, storage_path, original_filename, mime_type, file_size_bytes, processing_status
) values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '11111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.pdf',
  'owner-resume.pdf', 'application/pdf', 1024, 'uploaded'
);

insert into storage.objects (bucket_id, name, owner, owner_id, metadata)
values (
  'private-resumes',
  '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.pdf',
  '11111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  '{"mimetype":"application/pdf","size":1024}'::jsonb
);

insert into public.conversations (id, user_id, title)
values (
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  '11111111-1111-4111-8111-111111111111',
  'Owner private conversation'
);

insert into public.messages (id, conversation_id, user_id, role, content)
values (
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  '11111111-1111-4111-8111-111111111111',
  'user',
  'Owner private message'
);

insert into public.evidence_ledger (id, user_id, claim, evidence_excerpt)
values (
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  '11111111-1111-4111-8111-111111111111',
  'Owner private claim',
  'Synthetic test evidence'
);

insert into public.jobs (id, title, company, status)
values (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  'Synthetic test role', 'Navigator RLS Test', 'active'
);

insert into public.saved_jobs (user_id, job_id)
values (
  '11111111-1111-4111-8111-111111111111',
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
);

insert into public.resume_analysis_jobs (resume_asset_id, user_id, status)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '11111111-1111-4111-8111-111111111111',
  'processing'
);

-- The second authenticated candidate must not read, change or delete the owner's data.
set local role authenticated;
set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';

select results_eq(
  $$select count(*)::bigint from public.profiles where user_id = '11111111-1111-4111-8111-111111111111'$$,
  array[0::bigint],
  'another candidate cannot read the owner profile'
);
select results_eq(
  $select count(*)::bigint from public.resume_assets where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$,
  array[0::bigint],
  'another candidate cannot read the owner resume metadata or extracted text'
);
select results_eq(
  $select count(*)::bigint from storage.objects where bucket_id = 'private-resumes'
    and name = '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.pdf'$,
  array[0::bigint],
  'another candidate cannot read the owner private resume object'
);
select throws_ok(
  $insert into storage.objects (bucket_id, name, owner, owner_id, metadata)
    values ('private-resumes',
      '11111111-1111-4111-8111-111111111111/forged.pdf',
      '22222222-2222-4222-8222-222222222222',
      '22222222-2222-4222-8222-222222222222',
      '{"mimetype":"application/pdf","size":100}'::jsonb)$,
  '42501',
  null,
  'another candidate cannot upload into the owner storage folder'
);
select results_eq(
  $$select count(*)::bigint from public.conversations where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'$$,
  array[0::bigint],
  'another candidate cannot read the owner conversation'
);
select results_eq(
  $$select count(*)::bigint from public.messages where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$$,
  array[0::bigint],
  'another candidate cannot read the owner messages'
);
select results_eq(
  $$select count(*)::bigint from public.evidence_ledger where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'$$,
  array[0::bigint],
  'another candidate cannot read the owner evidence ledger'
);
select results_eq(
  $$select count(*)::bigint from public.saved_jobs where user_id = '11111111-1111-4111-8111-111111111111'$$,
  array[0::bigint],
  'another candidate cannot read the owner saved jobs'
);
select results_eq(
  $$select count(*)::bigint from public.resume_analysis_jobs where resume_asset_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$$,
  array[0::bigint],
  'another candidate cannot read the owner resume-analysis lock'
);

select is_empty(
  $$update public.resume_assets set original_filename = 'stolen.pdf'
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' returning id$$,
  'another candidate cannot update the owner resume'
);
select is_empty(
  $$delete from public.evidence_ledger
    where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' returning id$$,
  'another candidate cannot delete the owner evidence'
);
select is_empty(
  $$delete from public.saved_jobs
    where user_id = '11111111-1111-4111-8111-111111111111'
      and job_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee' returning job_id$$,
  'another candidate cannot delete the owner saved job'
);

-- Ownership cannot be forged on inserts or transferred through updates.
select throws_ok(
  $$insert into public.evidence_ledger (user_id, claim)
    values ('11111111-1111-4111-8111-111111111111', 'forged claim')$$,
  '42501',
  null,
  'another candidate cannot insert evidence on behalf of the owner'
);
select throws_ok(
  $$insert into public.profiles (user_id, full_name)
    values ('11111111-1111-4111-8111-111111111111', 'Forged profile')$$,
  '42501',
  null,
  'another candidate cannot insert a profile for the owner'
);
select is_empty(
  $$update public.resume_analysis_jobs set user_id = '22222222-2222-4222-8222-222222222222'
    where resume_asset_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' returning resume_asset_id$$,
  'another candidate cannot take over the owner resume-analysis lock'
);

-- Confirm the legitimate owner can still read their own private records.
set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
select results_eq(
  $$select count(*)::bigint from public.profiles where user_id = '11111111-1111-4111-8111-111111111111'$$,
  array[1::bigint],
  'owner can read their own profile'
);
select results_eq(
  $select count(*)::bigint from public.resume_assets where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'$,
  array[1::bigint],
  'owner can read their own resume'
);
select results_eq(
  $select count(*)::bigint from storage.objects where bucket_id = 'private-resumes'
    and name = '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.pdf'$,
  array[1::bigint],
  'owner can read their own private resume object'
);
select results_eq(
  $$select count(*)::bigint from public.evidence_ledger where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'$$,
  array[1::bigint],
  'owner can read their own evidence'
);
select results_eq(
  $select count(*)::bigint from public.messages where id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'$,
  array[1::bigint],
  'owner can read their own messages'
);
select throws_ok(
  $update public.profiles set user_id = '22222222-2222-4222-8222-222222222222'
    where user_id = '11111111-1111-4111-8111-111111111111' returning user_id$,
  '42501',
  null,
  'owner cannot transfer profile ownership to another candidate'
);

select * from finish();
rollback;
