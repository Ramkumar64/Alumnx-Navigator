-- Auth user creation is invoked by the trigger, not directly by API callers.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
