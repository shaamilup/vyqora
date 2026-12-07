begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('marketplace-images', 'marketplace-images', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public URLs serve images; only active users can manage files in their folder.
create policy "marketplace_images_read_own" on storage.objects
  for select to authenticated using (
    bucket_id = 'marketplace-images'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.current_user_is_active()
  );
create policy "marketplace_images_insert_own" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'marketplace-images'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.current_user_is_active()
  );
create policy "marketplace_images_delete_own" on storage.objects
  for delete to authenticated using (
    bucket_id = 'marketplace-images'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.current_user_is_active()
  );

commit;
