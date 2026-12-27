
create or replace function app_private.prevent_resort_review_identity_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.resort_id is distinct from old.resort_id
     or new.reviewer_id is distinct from old.reviewer_id
     or new.listing_id is distinct from old.listing_id then
    raise exception 'O vínculo da avaliação com a hospedagem não pode ser alterado.';
  end if;
  return new;
end;
$$;
revoke all on function app_private.prevent_resort_review_identity_change() from public, anon, authenticated;
drop trigger if exists resort_reviews_lock_identity on public.resort_reviews;
create trigger resort_reviews_lock_identity
before update on public.resort_reviews
for each row execute function app_private.prevent_resort_review_identity_change();
