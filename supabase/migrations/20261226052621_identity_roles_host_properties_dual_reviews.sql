
alter table public.profiles
  add column if not exists account_roles text[] not null default array['traveler']::text[],
  add column if not exists onboarding_completed boolean not null default false;

alter table public.profiles
  drop constraint if exists profiles_account_roles_check;
alter table public.profiles
  add constraint profiles_account_roles_check
  check (
    cardinality(account_roles) between 1 and 2
    and account_roles <@ array['traveler','host']::text[]
  );

create table if not exists app_private.user_identity (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  cpf_fingerprint text not null unique check (cpf_fingerprint ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
alter table app_private.user_identity enable row level security;
revoke all on app_private.user_identity from anon, authenticated;

do $$
begin
  if not exists (select 1 from vault.secrets where name='swapstay_cpf_hmac_key') then
    perform vault.create_secret(
      encode(gen_random_bytes(32),'hex'),
      'swapstay_cpf_hmac_key',
      'HMAC key for one-way CPF uniqueness fingerprints; never expose to clients'
    );
  end if;
end $$;

create or replace function app_private.is_valid_cpf(p_cpf text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := regexp_replace(coalesce(p_cpf,''),'[^0-9]','','g');
  i integer;
  total integer;
  digit integer;
begin
  if length(v) <> 11 or v ~ '^([0-9])\1{10}$' then return false; end if;
  total := 0;
  for i in 1..9 loop total := total + substring(v from i for 1)::integer * (11-i); end loop;
  digit := (total * 10) % 11; if digit = 10 then digit := 0; end if;
  if digit <> substring(v from 10 for 1)::integer then return false; end if;
  total := 0;
  for i in 1..10 loop total := total + substring(v from i for 1)::integer * (12-i); end loop;
  digit := (total * 10) % 11; if digit = 10 then digit := 0; end if;
  return digit = substring(v from 11 for 1)::integer;
end;
$$;

create or replace function app_private.register_my_cpf_impl(p_cpf text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cpf text := regexp_replace(coalesce(p_cpf,''),'[^0-9]','','g');
  v_key text;
  v_fingerprint text;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode='28000'; end if;
  if not app_private.is_valid_cpf(v_cpf) then raise exception 'cpf_invalid' using errcode='22023'; end if;
  select decrypted_secret into v_key
  from vault.decrypted_secrets where name='swapstay_cpf_hmac_key' limit 1;
  if v_key is null then raise exception 'cpf_service_unavailable'; end if;
  v_fingerprint := encode(extensions.hmac(v_cpf, v_key, 'sha256'),'hex');
  insert into app_private.user_identity(user_id,cpf_fingerprint)
  values(v_uid,v_fingerprint);
  update public.profiles set onboarding_completed=true,updated_at=now() where id=v_uid;
  return true;
exception
  when unique_violation then
    raise exception 'cpf_already_registered' using errcode='23505';
end;
$$;

create or replace function public.register_my_cpf(p_cpf text)
returns boolean
language sql
security invoker
set search_path = ''
as $$ select app_private.register_my_cpf_impl(p_cpf); $$;
revoke all on function public.register_my_cpf(text) from public, anon;
grant execute on function public.register_my_cpf(text) to authenticated;

create or replace function public.has_registered_cpf()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists(select 1 from app_private.user_identity where user_id=auth.uid());
$$;
revoke all on function public.has_registered_cpf() from public, anon;
grant execute on function public.has_registered_cpf() to authenticated;

create table if not exists public.host_properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  property_type text not null check (property_type in ('multiproperty','room','house','hotel','inn')),
  title text not null check (char_length(btrim(title)) between 3 and 120),
  description text,
  address text not null,
  city text not null,
  state text,
  country text not null default 'BR',
  latitude double precision,
  longitude double precision,
  photo_urls text[] not null default '{}'::text[],
  resort_id uuid references public.resorts(id) on delete set null,
  publication_status text not null default 'pending' check (publication_status in ('pending','published','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint host_properties_geo_pair check (
    (latitude is null and longitude is null) or
    (latitude between -90 and 90 and longitude between -180 and 180)
  )
);
create index if not exists host_properties_owner_idx on public.host_properties(owner_id,created_at desc);
create index if not exists host_properties_explore_idx on public.host_properties(publication_status,created_at desc);
alter table public.host_properties enable row level security;
drop policy if exists host_properties_public_read on public.host_properties;
create policy host_properties_public_read on public.host_properties
  for select to anon, authenticated using (publication_status='published' or owner_id=(select auth.uid()));
drop policy if exists host_properties_insert_own on public.host_properties;
create policy host_properties_insert_own on public.host_properties
  for insert to authenticated with check (owner_id=(select auth.uid()) and publication_status='pending');
drop policy if exists host_properties_update_own on public.host_properties;
create policy host_properties_update_own on public.host_properties
  for update to authenticated using (owner_id=(select auth.uid()))
  with check (owner_id=(select auth.uid()) and publication_status in ('pending','published'));
drop policy if exists host_properties_delete_own on public.host_properties;
create policy host_properties_delete_own on public.host_properties
  for delete to authenticated using (owner_id=(select auth.uid()));

alter table public.user_reviews
  add column if not exists review_type text not null default 'traveler';
update public.user_reviews ur
set review_type = case when l.owner_id=ur.reviewed_user_id then 'host' else 'traveler' end
from public.listings l where l.id=ur.listing_id;
alter table public.user_reviews
  drop constraint if exists user_reviews_review_type_check;
alter table public.user_reviews
  add constraint user_reviews_review_type_check check (review_type in ('host','traveler'));
alter table public.user_reviews
  drop constraint if exists user_reviews_one_per_listing_reviewer;
create unique index if not exists user_reviews_one_per_listing_reviewer_type
  on public.user_reviews(listing_id,reviewer_id,review_type);

drop policy if exists user_reviews_verified_participants_insert on public.user_reviews;
create policy user_reviews_verified_participants_insert on public.user_reviews
for insert to authenticated with check (
  reviewer_id=(select auth.uid())
  and exists (
    select 1 from public.listings l
    where l.id=user_reviews.listing_id
    and (
      exists (
        select 1 from public.rental_bookings rb
        where rb.listing_id=l.id and rb.status='completed'
        and (
          (rb.renter_id=(select auth.uid()) and l.owner_id=user_reviews.reviewed_user_id and user_reviews.review_type='host')
          or
          (l.owner_id=(select auth.uid()) and rb.renter_id=user_reviews.reviewed_user_id and user_reviews.review_type='traveler')
        )
      )
      or exists (
        select 1 from public.exchange_requests er
        where er.listing_id=l.id and er.status='accepted' and er.completed_at is not null
        and (
          (er.requester_id=(select auth.uid()) and l.owner_id=user_reviews.reviewed_user_id and user_reviews.review_type='host')
          or
          (l.owner_id=(select auth.uid()) and er.requester_id=user_reviews.reviewed_user_id and user_reviews.review_type='traveler')
        )
      )
    )
  )
);
