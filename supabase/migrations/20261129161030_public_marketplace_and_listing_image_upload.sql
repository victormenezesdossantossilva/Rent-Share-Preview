
-- Public marketplace: allow visitors to read only active listings and their resort names.
create policy "public_read_active_listings"
on public.listings
for select
to anon
using (status = 'active');

create policy "public_read_resorts"
on public.resorts
for select
to anon
using (true);

-- Authenticated members may add a resort to the shared catalog.
create policy "authenticated_create_resorts"
on public.resorts
for insert
to authenticated
with check ((select auth.uid()) is not null);

-- Listing photos: public read, uploads and changes restricted to the owner's folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-images', 'listing-images', true, 8388608, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "listing_images_public_read"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'listing-images');

create policy "listing_images_owner_upload"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'listing-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "listing_images_owner_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'listing-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'listing-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "listing_images_owner_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'listing-images'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
