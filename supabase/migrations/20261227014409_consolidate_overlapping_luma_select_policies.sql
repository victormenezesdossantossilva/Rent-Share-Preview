drop policy if exists luma_consent_admin_read on public.luma_consent_events;
drop policy if exists luma_consent_read_own on public.luma_consent_events;
create policy luma_consent_select_self_or_admin
on public.luma_consent_events
for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1 from public.luma_crm_admins a
    where a.user_id = (select auth.uid())
  )
);

drop policy if exists luma_contact_preferences_admin_read on public.luma_contact_preferences;
drop policy if exists luma_contact_preferences_own_read on public.luma_contact_preferences;
drop policy if exists luma_contact_preferences_own_write on public.luma_contact_preferences;
create policy luma_contact_preferences_select_self_or_admin
on public.luma_contact_preferences
for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1 from public.luma_crm_admins a
    where a.user_id = (select auth.uid())
  )
);
create policy luma_contact_preferences_insert_own
on public.luma_contact_preferences
for insert to authenticated
with check (user_id = (select auth.uid()));
create policy luma_contact_preferences_update_own
on public.luma_contact_preferences
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
create policy luma_contact_preferences_delete_own
on public.luma_contact_preferences
for delete to authenticated
using (user_id = (select auth.uid()));

drop policy if exists luma_personalization_admin_read on public.luma_personalization_consents;
drop policy if exists luma_personalization_self_read on public.luma_personalization_consents;
create policy luma_personalization_select_self_or_admin
on public.luma_personalization_consents
for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1 from public.luma_crm_admins a
    where a.user_id = (select auth.uid())
  )
);

drop policy if exists "Members can read own Luma travel profile" on public.luma_travel_profiles;
drop policy if exists luma_travel_profiles_crm_admin_select on public.luma_travel_profiles;
create policy luma_travel_profiles_select_self_or_admin
on public.luma_travel_profiles
for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1 from public.luma_crm_admins a
    where a.user_id = (select auth.uid())
  )
);