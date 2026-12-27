
create or replace function app_private.sync_luma_consent_to_contact_preferences()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.luma_contact_preferences(user_id,marketing_opt_in,allowed_channels,do_not_contact,updated_at)
  values (
    new.user_id,
    new.marketing_consent,
    case when new.marketing_consent then new.channels else '[]'::jsonb end,
    false,
    now()
  )
  on conflict(user_id) do update set
    marketing_opt_in=excluded.marketing_opt_in,
    allowed_channels=excluded.allowed_channels,
    do_not_contact=case when excluded.marketing_opt_in then false else public.luma_contact_preferences.do_not_contact end,
    updated_at=now();
  return new;
end;
$$;
revoke all on function app_private.sync_luma_consent_to_contact_preferences() from public, anon, authenticated;
drop trigger if exists trg_sync_luma_consent_to_contact_preferences on public.luma_consent_events;
create trigger trg_sync_luma_consent_to_contact_preferences
after insert on public.luma_consent_events
for each row execute function app_private.sync_luma_consent_to_contact_preferences();
revoke insert on public.luma_consent_events from authenticated;
