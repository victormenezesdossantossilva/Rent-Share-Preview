
alter table public.conversations add column if not exists created_by uuid references public.profiles(id);

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='rental_bookings' and policyname='renters_create_bookings') then
    create policy renters_create_bookings on public.rental_bookings for insert to authenticated
    with check (renter_id = (select auth.uid()) and exists (select 1 from public.listings l where l.id = listing_id and l.status = 'active' and l.owner_id <> (select auth.uid())));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='rental_bookings' and policyname='booking_parties_update') then
    create policy booking_parties_update on public.rental_bookings for update to authenticated
    using (renter_id = (select auth.uid()) or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = (select auth.uid())))
    with check (renter_id = (select auth.uid()) or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = (select auth.uid())));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='exchange_requests' and policyname='requesters_create_exchange') then
    create policy requesters_create_exchange on public.exchange_requests for insert to authenticated
    with check (requester_id = (select auth.uid()) and exists (select 1 from public.listings l where l.id = listing_id and l.status = 'active' and l.listing_type = 'exchange' and l.owner_id <> (select auth.uid())));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='exchange_requests' and policyname='exchange_parties_update') then
    create policy exchange_parties_update on public.exchange_requests for update to authenticated
    using (requester_id = (select auth.uid()) or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = (select auth.uid())))
    with check (requester_id = (select auth.uid()) or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = (select auth.uid())));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='conversations' and policyname='members_create_conversations') then
    create policy members_create_conversations on public.conversations for insert to authenticated
    with check (created_by = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='conversation_members' and policyname='conversation_creator_add_members') then
    create policy conversation_creator_add_members on public.conversation_members for insert to authenticated
    with check (user_id = (select auth.uid()) or exists (select 1 from public.conversations c where c.id = conversation_id and c.created_by = (select auth.uid())));
  end if;
end $$;

grant select, insert, update on public.conversations to authenticated;
grant select, insert on public.conversation_members to authenticated;
grant select, insert, update on public.rental_bookings to authenticated;
grant select, insert, update on public.exchange_requests to authenticated;
