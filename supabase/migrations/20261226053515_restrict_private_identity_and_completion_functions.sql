
revoke all on function app_private.is_valid_cpf(text) from public,anon,authenticated;
revoke all on function app_private.register_my_cpf_impl(text) from public,anon;
grant execute on function app_private.register_my_cpf_impl(text) to authenticated;
revoke all on function app_private.has_registered_cpf_impl() from public,anon;
grant execute on function app_private.has_registered_cpf_impl() to authenticated;
revoke all on function app_private.confirm_exchange_completion_impl(uuid) from public,anon;
grant execute on function app_private.confirm_exchange_completion_impl(uuid) to authenticated;
revoke all on function app_private.confirm_rental_completion_impl(uuid) from public,anon;
grant execute on function app_private.confirm_rental_completion_impl(uuid) to authenticated;
