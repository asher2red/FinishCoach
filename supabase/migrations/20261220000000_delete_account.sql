begin;

-- Lets a signed-in user permanently delete their own account from the app
-- (App Store Review Guideline 5.1.1(v), Google Play account deletion policy).
-- Deleting the auth user cascades to public.account_workspaces.
create function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_id uuid := auth.uid();
begin
  if account_id is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = account_id;
end;
$$;

revoke all on function public.delete_account() from public, anon, authenticated;
grant execute on function public.delete_account() to authenticated;

commit;
