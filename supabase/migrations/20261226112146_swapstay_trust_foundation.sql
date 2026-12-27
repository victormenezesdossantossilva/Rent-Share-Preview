alter table public.verification_requests
  add column if not exists verification_method text not null default 'manual_document',
  add column if not exists consent_version text,
  add column if not exists identity_consent_at timestamptz,
  add column if not exists biometric_consent_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists provider_name text,
  add column if not exists updated_at timestamptz not null default now();

alter table public.verification_requests
  add constraint verification_requests_method_check
  check (verification_method in ('manual_document','document_face_liveness'));

create index if not exists verification_requests_user_created_idx
  on public.verification_requests(user_id, created_at desc);

create schema if not exists app_private;

create table if not exists app_private.trust_verification_sessions (
  request_id uuid primary key references public.verification_requests(id) on delete cascade,
  provider_name text not null,
  provider_session_id text,
  provider_status text not null default 'not_configured',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table app_private.trust_verification_sessions enable row level security;
revoke all on app_private.trust_verification_sessions from public, anon, authenticated;
grant all on app_private.trust_verification_sessions to service_role;

comment on table app_private.trust_verification_sessions is
'Private SwapStay Trust provider session references. Never store document images, face images, biometric templates, or raw provider payloads here.';
comment on column public.verification_requests.biometric_consent_at is
'Timestamp of explicit, separately recorded biometric processing consent. No biometric template or image is stored in this table.';
