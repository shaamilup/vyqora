-- VYQORA Initial Database Schema, RLS Policies, Triggers & RPCs
-- Run in Supabase SQL Editor or via Supabase CLI migrations

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Core Profiles & Role Helpers
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  phone text default '',
  role text not null default 'consumer' check (role in ('consumer', 'seller', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  avatar_url text default '',
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.seller_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  shop_name text not null default 'My Fitness Shop',
  description text not null default '',
  contact_email text default '',
  contact_phone text default '',
  logo_url text default '',
  shop_status text not null default 'active' check (shop_status in ('active', 'pending', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Security-definer helper avoids recursive RLS lookups on profiles
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_is_active()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select status = 'active' from public.profiles where id = auth.uid()), false);
$$;

-- Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger seller_profiles_set_updated_at
before update on public.seller_profiles
for each row execute function public.set_updated_at();

-- Auto-create profile on Supabase Auth user creation.
-- IMPORTANT: Public sign-up metadata may only request 'consumer' or 'seller'.
-- Admin accounts must be promoted explicitly via SQL or service-role seed.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  final_role text;
  user_name text;
  user_phone text;
  shop_title text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'consumer');
  if requested_role = 'seller' then
    final_role := 'seller';
  else
    final_role := 'consumer';
  end if;

  user_name := coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(coalesce(new.email, 'user@vyqora.app'), '@', 1));
  user_phone := coalesce(new.raw_user_meta_data->>'phone', '');

  insert into public.profiles (id, name, email, phone, role, status)
  values (
    new.id,
    user_name,
    coalesce(new.email, ''),
    user_phone,
    final_role,
    'active'
  )
  on conflict (id) do nothing;

  if final_role = 'seller' then
    shop_title := coalesce(nullif(trim(new.raw_user_meta_data->>'shop_name'), ''), user_name || ' Studio');
    insert into public.seller_profiles (user_id, shop_name, contact_email, contact_phone, shop_status)
    values (new.id, shop_title, coalesce(new.email, ''), user_phone, 'active')
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2. Marketplace: Categories, Products, Cart, Orders
-- ---------------------------------------------------------------------------

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  parent_id uuid references public.categories (id) on delete set null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  brand text not null default 'VYQORA Essentials',
  name text not null,
  description text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text not null default '',
  status text not null default 'active' check (status in ('active', 'hidden', 'removed', 'pending')),
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_seller on public.products (seller_id);
create index if not exists idx_products_category on public.products (category_id);
create index if not exists idx_products_status on public.products (status);

create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  consumer_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  quantity integer not null default 1 check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (consumer_id, product_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  consumer_id uuid not null references public.profiles (id) on delete cascade,
  total_amount numeric(10, 2) not null default 0 check (total_amount >= 0),
  status text not null default 'New' check (status in ('New', 'Processing', 'Shipped', 'Completed', 'Cancelled')),
  shipping_address text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger orders_set_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  seller_id uuid not null references public.profiles (id) on delete cascade,
  product_name text not null,
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  item_status text not null default 'New' check (item_status in ('New', 'Processing', 'Shipped', 'Completed', 'Cancelled'))
);

create index if not exists idx_order_items_order on public.order_items (order_id);
create index if not exists idx_order_items_seller on public.order_items (seller_id);

-- Atomic checkout RPC: validates active consumer, stock, computes total, decrements stock, clears cart
create or replace function public.place_consumer_order(
  p_shipping_address text,
  p_notes text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_total numeric(10, 2) := 0;
  v_item record;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if public.current_user_role() <> 'consumer' or not public.current_user_is_active() then
    raise exception 'Active consumer account required';
  end if;

  if nullif(trim(p_shipping_address), '') is null then
    raise exception 'Shipping address is required';
  end if;

  -- Lock cart & product rows
  for v_item in
    select ci.id as cart_id, ci.quantity, p.id as product_id, p.name, p.price, p.stock, p.seller_id, p.status
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.consumer_id = v_user_id
    for update of p
  loop
    if v_item.status <> 'active' then
      raise exception 'Product "%" is no longer available', v_item.name;
    end if;
    if v_item.stock < v_item.quantity then
      raise exception 'Insufficient stock for "%"', v_item.name;
    end if;
    v_total := v_total + (v_item.price * v_item.quantity);
  end loop;

  if v_total <= 0 then
    raise exception 'Your cart is empty';
  end if;

  insert into public.orders (consumer_id, total_amount, status, shipping_address, notes)
  values (v_user_id, v_total, 'New', trim(p_shipping_address), coalesce(trim(p_notes), ''))
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, seller_id, product_name, unit_price, quantity, item_status)
  select v_order_id, p.id, p.seller_id, p.name, p.price, ci.quantity, 'New'
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.consumer_id = v_user_id;

  update public.products p
  set stock = p.stock - ci.quantity
  from public.cart_items ci
  where ci.product_id = p.id
    and ci.consumer_id = v_user_id;

  delete from public.cart_items where consumer_id = v_user_id;

  return v_order_id;
end;
$$;

-- Sync order status automatically based on its items when a seller updates an order_item
create or replace function public.sync_parent_order_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_statuses text[];
  v_next_status text := 'New';
begin
  select array_agg(distinct item_status) into v_statuses
  from public.order_items
  where order_id = new.order_id;

  if v_statuses = array['Completed'] then
    v_next_status := 'Completed';
  elsif 'Shipped' = any(v_statuses) then
    v_next_status := 'Shipped';
  elsif 'Processing' = any(v_statuses) then
    v_next_status := 'Processing';
  elsif v_statuses = array['Cancelled'] then
    v_next_status := 'Cancelled';
  else
    v_next_status := 'New';
  end if;

  update public.orders
  set status = v_next_status
  where id = new.order_id;

  return new;
end;
$$;

create trigger order_items_sync_order_status
after update of item_status on public.order_items
for each row execute function public.sync_parent_order_status();

-- ---------------------------------------------------------------------------
-- 3. Consumer Wellness & AI Fitness Chat
-- ---------------------------------------------------------------------------

create table if not exists public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  day_label text not null default 'Today',
  exercises jsonb not null default '[]'::jsonb,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.meal_ideas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  ingredients text not null default '',
  notes text not null default '',
  preference_tag text not null default 'Balanced',
  created_at timestamptz not null default now()
);

create table if not exists public.tracker_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  entry_date date not null default current_date,
  entry_type text not null check (entry_type in ('water', 'meal')),
  label text not null default '',
  amount_ml integer not null default 0,
  calories integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.fitness_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  category text not null default 'Workout',
  target_value numeric(10, 2) not null default 1 check (target_value > 0),
  current_value numeric(10, 2) not null default 0 check (current_value >= 0),
  unit text not null default 'sessions',
  target_date date,
  status text not null default 'active' check (status in ('active', 'completed')),
  created_at timestamptz not null default now()
);

create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'Fitness Coach Chat',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4. Reports & Admin Activity Logs
-- ---------------------------------------------------------------------------

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  target_type text not null default 'support' check (target_type in ('product', 'seller', 'support', 'other')),
  target_id text default '',
  subject text not null,
  details text not null default '',
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.seller_profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.workout_plans enable row level security;
alter table public.meal_ideas enable row level security;
alter table public.tracker_entries enable row level security;
alter table public.fitness_goals enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;
alter table public.reports enable row level security;
alter table public.admin_activity_logs enable row level security;

-- profiles: users read/update own profile (role/status changes require admin)
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.current_user_role() = 'admin');

create policy "profiles_update_own_safe" on public.profiles
  for update using (id = auth.uid() or public.current_user_role() = 'admin')
  with check (
    public.current_user_role() = 'admin'
    or (
      id = auth.uid()
      and role = (select p.role from public.profiles p where p.id = auth.uid())
      and status = (select p.status from public.profiles p where p.id = auth.uid())
    )
  );

-- seller_profiles: public/authenticated read for shop attribution, seller edits own, admin manages all
create policy "seller_profiles_select_all" on public.seller_profiles
  for select using (true);

create policy "seller_profiles_update_owner_or_admin" on public.seller_profiles
  for update using (user_id = auth.uid() or public.current_user_role() = 'admin')
  with check (user_id = auth.uid() or public.current_user_role() = 'admin');

create policy "seller_profiles_insert_owner_or_admin" on public.seller_profiles
  for insert with check (user_id = auth.uid() or public.current_user_role() = 'admin');

-- categories: readable by everyone, writable by admin
create policy "categories_select_all" on public.categories
  for select using (true);

create policy "categories_admin_write" on public.categories
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- products: active products visible to authenticated/public; sellers manage own; admins manage all
create policy "products_select_policy" on public.products
  for select using (
    status = 'active'
    or seller_id = auth.uid()
    or public.current_user_role() = 'admin'
  );

create policy "products_seller_insert" on public.products
  for insert with check (
    seller_id = auth.uid()
    and public.current_user_role() = 'seller'
    and public.current_user_is_active()
  );

create policy "products_seller_or_admin_update" on public.products
  for update using (seller_id = auth.uid() or public.current_user_role() = 'admin')
  with check (seller_id = auth.uid() or public.current_user_role() = 'admin');

create policy "products_seller_or_admin_delete" on public.products
  for delete using (seller_id = auth.uid() or public.current_user_role() = 'admin');

-- cart_items: consumer owns their cart
create policy "cart_items_consumer_all" on public.cart_items
  for all using (consumer_id = auth.uid())
  with check (consumer_id = auth.uid() and public.current_user_role() = 'consumer');

-- orders: consumer sees own orders; sellers see orders containing their items; admin sees all
create policy "orders_select_policy" on public.orders
  for select using (
    consumer_id = auth.uid()
    or public.current_user_role() = 'admin'
    or exists (
      select 1 from public.order_items oi
      where oi.order_id = orders.id and oi.seller_id = auth.uid()
    )
  );

create policy "orders_admin_update" on public.orders
  for update using (public.current_user_role() = 'admin');

-- order_items: consumer sees own order items; seller sees/updates their own item_status; admin sees all
create policy "order_items_select_policy" on public.order_items
  for select using (
    seller_id = auth.uid()
    or public.current_user_role() = 'admin'
    or exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.consumer_id = auth.uid()
    )
  );

create policy "order_items_seller_or_admin_update" on public.order_items
  for update using (seller_id = auth.uid() or public.current_user_role() = 'admin')
  with check (seller_id = auth.uid() or public.current_user_role() = 'admin');

-- wellness & chat: strictly owned by user_id
create policy "workout_plans_own" on public.workout_plans
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "meal_ideas_own" on public.meal_ideas
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "tracker_entries_own" on public.tracker_entries
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "fitness_goals_own" on public.fitness_goals
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "chat_sessions_own" on public.chat_sessions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "chat_messages_own" on public.chat_messages
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- reports: authenticated users can insert & view own; admins manage all
create policy "reports_insert_auth" on public.reports
  for insert with check (reporter_id = auth.uid());

create policy "reports_select_own_or_admin" on public.reports
  for select using (reporter_id = auth.uid() or public.current_user_role() = 'admin');

create policy "reports_admin_update" on public.reports
  for update using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- admin_activity_logs: admin only
create policy "admin_logs_admin_all" on public.admin_activity_logs
  for all using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- ---------------------------------------------------------------------------
-- 6. Direct Seller Profile FK & Supabase Role Grants
-- ---------------------------------------------------------------------------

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
