
create table if not exists public.luma_personalization_consents (
 user_id uuid primary key references auth.users(id) on delete cascade,
 consented boolean not null default false,
 consent_version text not null default '1.0',
 purpose text not null default 'Salvar preferências de viagem para personalizar a experiência SwapStay',
 accepted_at timestamptz,
 revoked_at timestamptz,
 updated_at timestamptz not null default now()
);
alter table public.luma_personalization_consents enable row level security;
drop policy if exists luma_personalization_self_read on public.luma_personalization_consents;
create policy luma_personalization_self_read on public.luma_personalization_consents for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists luma_personalization_self_insert on public.luma_personalization_consents;
create policy luma_personalization_self_insert on public.luma_personalization_consents for insert to authenticated with check (user_id=(select auth.uid()));
drop policy if exists luma_personalization_self_update on public.luma_personalization_consents;
create policy luma_personalization_self_update on public.luma_personalization_consents for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
drop policy if exists luma_personalization_admin_read on public.luma_personalization_consents;
create policy luma_personalization_admin_read on public.luma_personalization_consents for select to authenticated using (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())));
grant select,insert,update on public.luma_personalization_consents to authenticated;
