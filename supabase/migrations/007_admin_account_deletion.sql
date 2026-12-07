begin;

-- Storage cleanup uses the caller's session, never a service-role key.
create function public.admin_can_delete_account_files(p_folder text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'active')
  and exists(select 1 from public.profiles
    where id::text = p_folder and role in ('consumer', 'seller') and id <> auth.uid());
$$;
revoke all on function public.admin_can_delete_account_files(text) from public, anon, authenticated;
grant execute on function public.admin_can_delete_account_files(text) to authenticated;

create policy admin_account_files_select on storage.objects for select to authenticated using (
  bucket_id in ('marketplace-images', 'seller-verification-documents')
  and public.admin_can_delete_account_files(split_part(name, '/', 1))
);
create policy admin_account_files_delete on storage.objects for delete to authenticated using (
  bucket_id in ('marketplace-images', 'seller-verification-documents')
  and public.admin_can_delete_account_files(split_part(name, '/', 1))
);

create function public.admin_delete_account(p_user_id uuid, p_confirmation text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_admin_id uuid := auth.uid();
  v_role text;
begin
  perform 1 from public.profiles
    where id = v_admin_id and role = 'admin' and status = 'active' for update;
  if not found then
    raise exception 'Active administrator required' using errcode = '42501';
  end if;
  if p_confirmation is distinct from 'DELETE' then
    raise exception 'Type DELETE to confirm account deletion';
  end if;
  if p_user_id = v_admin_id then
    raise exception 'Administrator accounts cannot be deleted' using errcode = '42501';
  end if;
  select role into v_role from public.profiles where id = p_user_id for update;
  if not found then raise exception 'Account no longer exists'; end if;
  if v_role not in ('consumer', 'seller') then
    raise exception 'Administrator accounts cannot be deleted' using errcode = '42501';
  end if;

  -- Refuse to orphan files if the RPC is invoked without Storage API cleanup.
  if exists(select 1 from storage.objects
    where bucket_id in ('marketplace-images', 'seller-verification-documents')
      and split_part(name, '/', 1) = p_user_id::text) then
    raise exception 'Remove account files before deleting the account';
  end if;
  delete from auth.users where id = p_user_id;
  if not found then raise exception 'Account no longer exists'; end if;
  insert into public.admin_activity_logs(admin_id, action, target_type, target_id, metadata)
    values(v_admin_id, 'account_deleted', 'profile', p_user_id::text,
      jsonb_build_object('role', v_role));
end;
$$;
revoke all on function public.admin_delete_account(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_delete_account(uuid, text) to authenticated;

commit;
