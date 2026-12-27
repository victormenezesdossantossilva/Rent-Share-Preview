
grant usage on schema app_private to anon, authenticated;
grant execute on function app_private.swapstay_public_destination_map_impl() to anon, authenticated;
grant execute on function app_private.swapstay_find_exchange_matches_impl(uuid) to authenticated;
