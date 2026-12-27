create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  in_app_enabled boolean not null default true,
  match_alerts_enabled boolean not null default true,
  community_digest_enabled boolean not null default false,
  push_enabled boolean not null default false,
  email_enabled boolean not null default false,
  quiet_hours_enabled boolean not null default true,
  quiet_start time not null default '22:00',
  quiet_end time not null default '08:00',
  timezone text not null default 'America/Sao_Paulo',
  max_daily_alerts integer not null default 5 check (max_daily_alerts between 1 and 20),
  email_consent_at timestamptz,
  push_consent_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint notification_preferences_timezone_length check (char_length(timezone) between 1 and 80)
);
alter table public.notification_preferences enable row level security;
revoke all on table public.notification_preferences from anon, authenticated;
grant select, insert, update on table public.notification_preferences to authenticated;
drop policy if exists notification_preferences_select_own on public.notification_preferences;
create policy notification_preferences_select_own on public.notification_preferences for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists notification_preferences_insert_own on public.notification_preferences;
create policy notification_preferences_insert_own on public.notification_preferences for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists notification_preferences_update_own on public.notification_preferences;
create policy notification_preferences_update_own on public.notification_preferences for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
comment on table public.notification_preferences is 'Preferências individuais de alertas. Consentimentos de canais externos são separados; push/e-mail só podem ser ativados após opt-in explícito.';