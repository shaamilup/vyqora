-- Run this in Supabase SQL Editor to grant table/sequence/function privileges
-- to Supabase API roles (service_role, authenticated, anon) and add the
-- direct foreign key from products.seller_id -> seller_profiles.user_id.

grant usage on schema public to anon, authenticated, service_role;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.place_consumer_order(text, text) to authenticated;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.current_user_is_active() to authenticated;

grant select on public.categories, public.products, public.seller_profiles to anon;

alter default privileges in schema public
  grant all privileges on tables to service_role;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'products_seller_profile_fkey'
  ) then
    alter table public.products
      add constraint products_seller_profile_fkey
      foreign key (seller_id) references public.seller_profiles (user_id)
      on delete cascade;
  end if;
end $$;
