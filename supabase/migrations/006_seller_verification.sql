begin;

create table public.seller_verifications (
  seller_id uuid primary key references public.seller_profiles(user_id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started','pending','verified','rejected')),
  latest_application_id uuid,
  updated_at timestamptz not null default now()
);
create table public.seller_verification_applications (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.seller_profiles(user_id) on delete cascade,
  revision integer not null,
  status text not null default 'draft' check (status in ('draft','pending','verified','rejected')),
  details jsonb not null default '{}'::jsonb,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  rejection_reason text,
  created_at timestamptz not null default now(),
  unique(seller_id, revision)
);
alter table public.seller_verifications add foreign key (latest_application_id)
  references public.seller_verification_applications(id) on delete set null;
create table public.seller_verification_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.seller_verification_applications(id) on delete cascade,
  kind text not null check (kind in ('pan','address','gst')),
  storage_path text not null,
  filename text not null check (length(filename) between 1 and 200),
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png')),
  size_bytes integer not null check (size_bytes between 1 and 5242880),
  unique(application_id,kind)
);
create index on public.seller_verification_documents(storage_path);
create index on public.seller_verification_applications(seller_id, created_at desc);
create index on public.seller_verifications(status);

create function public.initialize_seller_verification() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.seller_verifications(seller_id) values(new.user_id) on conflict do nothing;
  return new;
end $$;
create trigger initialize_seller_verification after insert on public.seller_profiles
  for each row execute function public.initialize_seller_verification();
-- Deliberately require verification for every existing seller as well.
insert into public.seller_verifications(seller_id) select user_id from public.seller_profiles;

create function public.seller_is_verified(p_seller uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.seller_verifications v join public.profiles p on p.id=v.seller_id
    where v.seller_id=p_seller and v.status='verified' and p.role='seller' and p.status='active');
$$;
create function public.seller_is_available(p_seller uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.seller_is_verified(p_seller) and exists(
    select 1 from public.seller_profiles where user_id=p_seller and shop_status='active');
$$;
create function public.owns_verification_application(p_id uuid, p_draft_only boolean default false)
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_user_role()='seller' and public.current_user_is_active() and exists(
    select 1 from public.seller_verification_applications where id=p_id and seller_id=auth.uid()
      and (not p_draft_only or status='draft'));
$$;

alter table public.seller_verifications enable row level security;
alter table public.seller_verification_applications enable row level security;
alter table public.seller_verification_documents enable row level security;
revoke all on public.seller_verifications, public.seller_verification_applications,
  public.seller_verification_documents from anon, authenticated;
grant select on public.seller_verifications to anon, authenticated;
grant select on public.seller_verification_applications, public.seller_verification_documents to authenticated;
create policy verification_summary_read on public.seller_verifications for select using (
  status='verified' or seller_id=auth.uid() or public.current_user_role()='admin');
create policy verification_application_read on public.seller_verification_applications for select to authenticated using (
  (seller_id=auth.uid() and public.current_user_is_active()) or (public.current_user_role()='admin' and public.current_user_is_active()));
create policy verification_document_read on public.seller_verification_documents for select to authenticated using (
  public.owns_verification_application(application_id) or (public.current_user_role()='admin' and public.current_user_is_active()));

create function public.save_seller_verification(p_details jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_summary public.seller_verifications; v_app public.seller_verification_applications; v_id uuid;
begin
  if public.current_user_role()<>'seller' or not public.current_user_is_active() then raise exception 'Active seller account required'; end if;
  if jsonb_typeof(p_details)<>'object' or octet_length(p_details::text)>16384 then raise exception 'Invalid business details'; end if;
  if exists(select 1 from jsonb_each(p_details) e where
    e.key not in ('businessName','businessType','ownerName','email','phone','address','addressLine2','city','state','pinCode','pan','gstRegistered','gstin','exemptionReason','exemptionDeclared')
    or (e.key in ('gstRegistered','exemptionDeclared') and jsonb_typeof(e.value)<>'boolean')
    or (e.key not in ('gstRegistered','exemptionDeclared') and (jsonb_typeof(e.value)<>'string' or length(e.value#>>'{}')>1000)))
    then raise exception 'Invalid business details'; end if;
  p_details:='{"businessName":"","businessType":"","ownerName":"","email":"","phone":"","address":"","addressLine2":"","city":"","state":"","pinCode":"","pan":"","gstRegistered":true,"gstin":"","exemptionReason":"","exemptionDeclared":false}'::jsonb||p_details;
  select * into v_summary from public.seller_verifications where seller_id=auth.uid() for update;
  if not found then raise exception 'Verification is not configured for this seller'; end if;
  if v_summary.status in ('pending','verified') then raise exception 'This application cannot be edited'; end if;
  select * into v_app from public.seller_verification_applications where id=v_summary.latest_application_id;
  if v_app.status='draft' then
    update public.seller_verification_applications set details=p_details where id=v_app.id;
    return v_app.id;
  end if;
  insert into public.seller_verification_applications(seller_id,revision,details)
    values(auth.uid(),coalesce(v_app.revision,0)+1,p_details) returning id into v_id;
  -- Reuse immutable rejected documents until the seller explicitly replaces them.
  if v_app.id is not null then
    insert into public.seller_verification_documents(application_id,kind,storage_path,filename,mime_type,size_bytes)
      select v_id,kind,storage_path,filename,mime_type,size_bytes
      from public.seller_verification_documents where application_id=v_app.id;
  end if;
  update public.seller_verifications set latest_application_id=v_id,updated_at=now() where seller_id=auth.uid();
  return v_id;
end $$;

create function public.register_verification_document(
  p_application uuid,p_kind text,p_path text,p_filename text,p_mime text,p_size integer
) returns text language plpgsql security definer set search_path = public as $$
declare v_app public.seller_verification_applications; v_old text;
begin
  select * into v_app from public.seller_verification_applications where id=p_application for update;
  if not public.owns_verification_application(p_application,true) then raise exception 'Draft application required'; end if;
  if p_path not like auth.uid()::text||'/'||p_application::text||'/%' or
    not exists(select 1 from storage.objects where bucket_id='seller-verification-documents' and name=p_path)
    then raise exception 'Upload this document to your own application first'; end if;
  select storage_path into v_old from public.seller_verification_documents where application_id=p_application and kind=p_kind;
  insert into public.seller_verification_documents(application_id,kind,storage_path,filename,mime_type,size_bytes)
    values(p_application,p_kind,p_path,p_filename,p_mime,p_size)
    on conflict(application_id,kind) do update set storage_path=excluded.storage_path,filename=excluded.filename,
      mime_type=excluded.mime_type,size_bytes=excluded.size_bytes;
  return v_old;
end $$;

create function public.submit_seller_verification(p_application uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_app public.seller_verification_applications; d jsonb; k text;
begin
  perform 1 from public.seller_verifications where seller_id=auth.uid() for update;
  select * into v_app from public.seller_verification_applications where id=p_application for update;
  if not public.owns_verification_application(p_application,true) or not exists(
    select 1 from public.seller_verifications where seller_id=auth.uid() and latest_application_id=p_application and status in ('not_started','rejected'))
    then raise exception 'Draft application required'; end if;
  d:=v_app.details;
  foreach k in array array['businessName','businessType','ownerName','email','phone','address','city','state','pinCode','pan'] loop
    if nullif(trim(d->>k),'') is null then raise exception 'Complete all required business and tax details'; end if;
  end loop;
  if length(d->>'businessName')<2 or length(d->>'ownerName')<2 or length(d->>'address')<5
    or length(d->>'city')<2 or length(d->>'state')<2
    or d->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or d->>'phone' !~ '^\+91[1-9][0-9]{9}$'
    or d->>'pinCode' !~ '^[1-9][0-9]{5}$'
    or d->>'pan' !~ '^[A-Z]{5}[0-9]{4}[A-Z]$'
    or d->>'businessType' not in ('Sole proprietorship','Partnership','LLP','Private limited company','Public limited company','Other')
    then raise exception 'Check the business details, Indian phone, PIN code, and PAN'; end if;
  if d->>'gstRegistered' not in ('true','false') or d->>'gstRegistered' is null then raise exception 'Select GST registration status'; end if;
  if (d->>'gstRegistered')::boolean then
    if coalesce(d->>'gstin','') !~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'
      or substring(d->>'gstin' from 3 for 10)<>d->>'pan' then raise exception 'Enter a valid GSTIN matching the PAN'; end if;
  elsif length(trim(coalesce(d->>'exemptionReason','')))<10 or coalesce(d->>'exemptionDeclared','false')<>'true' then
    raise exception 'Provide a GST exemption reason and accept the declaration';
  end if;
  foreach k in array case when (d->>'gstRegistered')::boolean then array['pan','address','gst'] else array['pan','address'] end loop
    if not exists(select 1 from public.seller_verification_documents doc join storage.objects o
      on o.bucket_id='seller-verification-documents' and o.name=doc.storage_path
      where doc.application_id=p_application and doc.kind=k
        and split_part(doc.storage_path,'/',1)=auth.uid()::text)
      then raise exception 'Upload all required verification documents'; end if;
  end loop;
  -- Discard inactive GST data from this submission; prior revisions remain intact.
  if not (d->>'gstRegistered')::boolean then
    d:=d||'{"gstin":""}'::jsonb;
    delete from public.seller_verification_documents where application_id=p_application and kind='gst';
  else d:=d||'{"exemptionReason":"","exemptionDeclared":false}'::jsonb;
  end if;
  update public.seller_verification_applications set status='pending',details=d,submitted_at=now() where id=p_application;
  update public.seller_verifications set status='pending',updated_at=now() where seller_id=auth.uid();
end $$;

create function public.review_seller_verification(p_application uuid,p_decision text,p_reason text default '') returns void
language plpgsql security definer set search_path = public as $$
declare v_app public.seller_verification_applications; v_seller uuid;
begin
  if public.current_user_role()<>'admin' or not public.current_user_is_active() then raise exception 'Active administrator required'; end if;
  if p_decision not in ('verified','rejected') then raise exception 'Invalid review decision'; end if;
  if p_decision='rejected' and length(trim(coalesce(p_reason,'')))<10 then raise exception 'Provide a rejection reason of at least 10 characters'; end if;
  if length(p_reason)>2000 then raise exception 'Rejection reason is too long'; end if;
  select seller_id into v_seller from public.seller_verification_applications where id=p_application;
  perform 1 from public.seller_verifications where seller_id=v_seller for update;
  select * into v_app from public.seller_verification_applications where id=p_application for update;
  if v_app.status is distinct from 'pending' or not exists(select 1 from public.seller_verifications
    where seller_id=v_app.seller_id and status='pending' and latest_application_id=p_application)
    then raise exception 'This application has already been reviewed or replaced'; end if;
  update public.seller_verification_applications set status=p_decision,reviewed_at=now(),reviewed_by=auth.uid(),
    rejection_reason=case when p_decision='rejected' then trim(p_reason) else null end where id=p_application;
  update public.seller_verifications set status=p_decision,updated_at=now() where seller_id=v_app.seller_id;
  insert into public.admin_activity_logs(admin_id,action,target_type,target_id,metadata)
    values(auth.uid(),'seller_verification_'||p_decision,'seller_verification',p_application::text,
      jsonb_build_object('seller_id',v_app.seller_id,'revision',v_app.revision));
end $$;

-- Tax documents never share the public marketplace-image bucket.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('seller-verification-documents','seller-verification-documents',false,5242880,
  array['application/pdf','image/jpeg','image/png']);
create policy verification_storage_read on storage.objects for select to authenticated using (
  bucket_id='seller-verification-documents' and public.current_user_is_active() and (
    public.current_user_role()='admin' or (public.current_user_role()='seller' and split_part(name,'/',1)=auth.uid()::text)));
create policy verification_storage_insert on storage.objects for insert to authenticated with check (
  bucket_id='seller-verification-documents' and split_part(name,'/',1)=auth.uid()::text
  and public.owns_verification_application((storage.foldername(name))[2]::uuid,true));
create policy verification_storage_delete on storage.objects for delete to authenticated using (
  bucket_id='seller-verification-documents' and split_part(name,'/',1)=auth.uid()::text
  and public.owns_verification_application((storage.foldername(name))[2]::uuid,true)
  and not exists(select 1 from public.seller_verification_documents where storage_path=name));

-- A public shop toggle must never grant marketplace access without verification.
drop policy seller_profiles_select_all on public.seller_profiles;
create policy seller_profiles_select_all on public.seller_profiles for select using (
  public.seller_is_available(user_id) or user_id=auth.uid() or public.current_user_role()='admin');
drop policy seller_profiles_update_owner_or_admin on public.seller_profiles;
create policy seller_profiles_update_owner_or_admin on public.seller_profiles for update
  using ((user_id=auth.uid() and public.seller_is_verified(auth.uid())) or public.current_user_role()='admin')
  with check ((user_id=auth.uid() and public.seller_is_verified(auth.uid())) or public.current_user_role()='admin');
drop policy seller_profiles_insert_owner_or_admin on public.seller_profiles;
create policy seller_profiles_insert_owner_or_admin on public.seller_profiles for insert with check (
  (user_id=auth.uid() and public.current_user_role()='seller' and public.current_user_is_active()) or public.current_user_role()='admin');
drop policy products_select_policy on public.products;
create policy products_select_policy on public.products for select using (
  (status='active' and public.seller_is_available(seller_id))
  or (seller_id=auth.uid() and public.seller_is_verified(auth.uid())) or public.current_user_role()='admin');
drop policy products_seller_insert on public.products;
create policy products_seller_insert on public.products for insert with check (
  seller_id=auth.uid() and public.seller_is_verified(auth.uid()));
drop policy products_seller_or_admin_update on public.products;
create policy products_seller_or_admin_update on public.products for update
  using ((seller_id=auth.uid() and public.seller_is_verified(auth.uid())) or public.current_user_role()='admin')
  with check ((seller_id=auth.uid() and public.seller_is_verified(auth.uid())) or public.current_user_role()='admin');
drop policy products_seller_or_admin_delete on public.products;
create policy products_seller_or_admin_delete on public.products for delete using (
  (seller_id=auth.uid() and public.seller_is_verified(auth.uid())) or public.current_user_role()='admin');
drop policy categories_select_all on public.categories;
create policy categories_select_all on public.categories for select using (
  seller_id is null or public.seller_is_available(seller_id)
  or (seller_id=auth.uid() and public.seller_is_verified(auth.uid())) or public.current_user_role()='admin');
drop policy categories_seller_insert on public.categories;
drop policy categories_seller_update on public.categories;
drop policy categories_seller_delete on public.categories;
create policy categories_seller_insert on public.categories for insert with check (
  seller_id=auth.uid() and public.seller_is_verified(auth.uid()));
create policy categories_seller_update on public.categories for update
  using (seller_id=auth.uid() and public.seller_is_verified(auth.uid()))
  with check (seller_id=auth.uid() and public.seller_is_verified(auth.uid()));
create policy categories_seller_delete on public.categories for delete using (
  seller_id=auth.uid() and public.seller_is_verified(auth.uid()));
drop policy order_items_seller_or_admin_update on public.order_items;
create policy order_items_seller_or_admin_update on public.order_items for update
  using ((seller_id=auth.uid() and public.seller_is_verified(auth.uid())) or public.current_user_role()='admin')
  with check ((seller_id=auth.uid() and public.seller_is_verified(auth.uid())) or public.current_user_role()='admin');
create or replace function public.current_seller_has_order(p_order_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.seller_is_verified(auth.uid()) and exists(
    select 1 from public.order_items where order_id=p_order_id and seller_id=auth.uid());
$$;
drop policy order_items_select_policy on public.order_items;
create policy order_items_select_policy on public.order_items for select to authenticated using (
  (seller_id=auth.uid() and public.seller_is_verified(auth.uid()))
  or public.current_user_role()='admin' or public.current_consumer_owns_order(order_id));

-- The security-definer checkout RPC bypasses RLS, so enforce availability inside
-- the transaction too. The product trigger also protects direct cart API writes.
create function public.check_cart_product_verification() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists(select 1 from public.products where id=new.product_id and status='active'
    and public.seller_is_available(seller_id)) then raise exception 'This product is no longer available'; end if;
  return new;
end $$;
create trigger check_cart_product_verification before insert or update on public.cart_items
  for each row execute function public.check_cart_product_verification();
-- Validate order-item creation inside checkout before stock/cart mutations commit.
create function public.check_order_seller_verification() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.seller_is_available(new.seller_id) then raise exception 'A seller in your cart is unavailable or unverified'; end if;
  return new;
end $$;
create trigger check_order_seller_verification before insert on public.order_items
  for each row execute function public.check_order_seller_verification();

revoke all on function public.initialize_seller_verification(), public.save_seller_verification(jsonb),
  public.register_verification_document(uuid,text,text,text,text,integer),public.submit_seller_verification(uuid),
  public.review_seller_verification(uuid,text,text),public.check_cart_product_verification(),public.check_order_seller_verification()
  from public,anon,authenticated;
grant execute on function public.save_seller_verification(jsonb),public.register_verification_document(uuid,text,text,text,text,integer),
  public.submit_seller_verification(uuid),public.review_seller_verification(uuid,text,text) to authenticated;
revoke all on function public.seller_is_verified(uuid),public.seller_is_available(uuid),public.owns_verification_application(uuid,boolean) from public;
grant execute on function public.seller_is_verified(uuid),public.seller_is_available(uuid) to anon,authenticated;
grant execute on function public.owns_verification_application(uuid,boolean) to authenticated;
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
    if not public.seller_is_available(v_item.seller_id) then
      raise exception 'A seller in your cart is unavailable or unverified';
    end if;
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


commit;
