
create schema if not exists app_private;
create or replace function app_private.capture_luma_signup_consent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if m->>'terms_accepted' = 'true' then
    insert into public.luma_consent_events
      (user_id, terms_version, privacy_version, terms_accepted, privacy_acknowledged,
       personalization_consent, marketing_consent, channels, source, accepted_at)
    values
      (new.id,
       coalesce(nullif(m->>'terms_version',''),'swapstay-terms-draft-2026-12-26'),
       coalesce(nullif(m->>'privacy_version',''),'swapstay-privacy-draft-2026-12-26'),
       true,
       coalesce((m->>'privacy_acknowledged')::boolean,true),
       coalesce((m->>'personalization_consent')::boolean,false),
       coalesce((m->>'marketing_consent')::boolean,false),
       coalesce(m->'marketing_channels','[]'::jsonb),
       'signup',
       coalesce((m->>'consent_accepted_at')::timestamptz,now()));
  end if;
  return new;
end;
$$;
revoke all on function app_private.capture_luma_signup_consent() from public, anon, authenticated;
drop trigger if exists trg_capture_luma_signup_consent on auth.users;
create trigger trg_capture_luma_signup_consent
after insert on auth.users
for each row execute function app_private.capture_luma_signup_consent();
