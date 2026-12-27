
drop policy if exists host_properties_insert_own on public.host_properties;
create policy host_properties_insert_own on public.host_properties
for insert to authenticated
with check (owner_id=(select auth.uid()) and publication_status in ('pending','published'));
