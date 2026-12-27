alter table public.luma_visitor_leads
  alter column consented set default false,
  alter column consented_at drop default;
alter table public.luma_visitor_leads
  add constraint luma_visitor_leads_consent_timestamp_check
  check (consented = false or consented_at is not null);