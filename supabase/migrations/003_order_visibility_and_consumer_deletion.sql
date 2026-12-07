-- Apply before deploying the consumer dashboard/profile changes.
begin;

-- Orders and order_items previously selected through one another's RLS
-- policies, causing infinite recursion even for legitimate participants.
-- These helpers run as the migration owner and only disclose participation
-- by the authenticated caller. Never accept a caller-supplied user ID.
create or replace function public.current_consumer_owns_order(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.orders
    where id = p_order_id and consumer_id = auth.uid()
  );
$$;

create or replace function public.current_seller_has_order(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.order_items
    where order_id = p_order_id and seller_id = auth.uid()
  );
$$;

revoke all on function public.current_consumer_owns_order(uuid) from public, anon, authenticated;
revoke all on function public.current_seller_has_order(uuid) from public, anon, authenticated;
grant execute on function public.current_consumer_owns_order(uuid) to authenticated;
grant execute on function public.current_seller_has_order(uuid) to authenticated;

drop policy if exists "orders_select_policy" on public.orders;
create policy "orders_select_policy" on public.orders
  for select to authenticated using (
    consumer_id = auth.uid()
    or public.current_user_role() = 'admin'
    or public.current_seller_has_order(id)
  );

drop policy if exists "order_items_select_policy" on public.order_items;
create policy "order_items_select_policy" on public.order_items
  for select to authenticated using (
    seller_id = auth.uid()
    or public.current_user_role() = 'admin'
    or public.current_consumer_owns_order(order_id)
  );

-- Permanently delete only the active consumer making this request. Existing
-- ON DELETE CASCADE constraints remove profile, orders/items, cart, wellness,
-- and chat data together with the auth account. Reports normally SET NULL,
-- so explicitly remove the consumer's reports within this same transaction.
create or replace function public.delete_consumer_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  perform 1 from public.profiles
  where id = v_user_id and role = 'consumer' and status = 'active'
  for update;
  if not found then
    raise exception 'Active consumer account required' using errcode = '42501';
  end if;

  delete from public.reports where reporter_id = v_user_id;
  delete from auth.users where id = v_user_id;
  if not found then
    raise exception 'Account no longer exists';
  end if;
end;
$$;

revoke all on function public.delete_consumer_account() from public, anon, authenticated;
grant execute on function public.delete_consumer_account() to authenticated;

commit;
