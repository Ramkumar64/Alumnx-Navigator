create policy evidence_insert_own on public.evidence_ledger
for insert to authenticated with check ((select auth.uid())=user_id);
grant insert on public.evidence_ledger to authenticated;
