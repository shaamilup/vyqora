begin;

alter table public.categories
  add column if not exists seller_id uuid references public.seller_profiles(user_id) on delete cascade;
alter table public.categories drop constraint if exists categories_slug_key;
alter table public.categories add constraint categories_seller_slug_key
  unique nulls not distinct (seller_id, slug);
create index if not exists idx_categories_seller on public.categories(seller_id);

-- Preserve legacy shared categories as admin templates, but give every shop
-- independent copies of the categories its existing products use.
do $$
declare
  legacy record;
  owned_id uuid;
begin
  for legacy in
    select distinct p.seller_id, c.id, c.name, c.slug, c.description, c.sort_order
    from public.products p join public.categories c on c.id = p.category_id
    where c.seller_id is null
  loop
    insert into public.categories (seller_id, name, slug, description, sort_order)
    values (legacy.seller_id, legacy.name, legacy.slug, legacy.description, legacy.sort_order)
    on conflict (seller_id, slug) do update set name = excluded.name
    returning id into owned_id;
    update public.products set category_id = owned_id
    where seller_id = legacy.seller_id and category_id = legacy.id;
  end loop;
end;
$$;

create policy "categories_seller_insert" on public.categories
  for insert to authenticated with check (
    seller_id = auth.uid() and public.current_user_role() = 'seller'
    and public.current_user_is_active()
  );
create policy "categories_seller_update" on public.categories
  for update to authenticated using (
    seller_id = auth.uid() and public.current_user_role() = 'seller'
    and public.current_user_is_active()
  ) with check (seller_id = auth.uid());
create policy "categories_seller_delete" on public.categories
  for delete to authenticated using (
    seller_id = auth.uid() and public.current_user_role() = 'seller'
    and public.current_user_is_active()
  );

-- Prevent direct API requests from assigning another shop's categories.
create or replace function public.check_product_category_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.category_id is not null and not exists (
    select 1 from public.categories c
    where c.id = new.category_id and c.seller_id = new.seller_id
  ) then
    raise exception 'Select a category belonging to this shop' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.check_product_category_owner() from public, anon, authenticated;
create trigger products_category_owner
before insert or update of category_id, seller_id on public.products
for each row execute function public.check_product_category_owner();

commit;
