create index if not exists club_offer_matches_listing_id_idx
  on app_private.club_offer_matches (listing_id);
create index if not exists exchange_completion_confirmations_user_id_idx
  on app_private.exchange_completion_confirmations (user_id);
create index if not exists rental_completion_confirmations_user_id_idx
  on app_private.rental_completion_confirmations (user_id);
create index if not exists social_booking_credit_conversions_click_id_idx
  on app_private.social_booking_credit_conversions (click_id);
create index if not exists social_booking_credit_conversions_listing_id_idx
  on app_private.social_booking_credit_conversions (listing_id);
create index if not exists host_properties_resort_id_idx
  on public.host_properties (resort_id);
create index if not exists luma_admin_directives_updated_by_idx
  on public.luma_admin_directives (updated_by);
create index if not exists luma_improvement_proposals_reviewed_by_idx
  on public.luma_improvement_proposals (reviewed_by);
create index if not exists luma_support_cases_conversation_id_idx
  on public.luma_support_cases (conversation_id);
create index if not exists notifications_listing_id_idx
  on public.notifications (listing_id);
create index if not exists notifications_saved_search_id_idx
  on public.notifications (saved_search_id);
create index if not exists push_delivery_attempts_subscription_id_idx
  on public.push_delivery_attempts (subscription_id);
create index if not exists swapstay_daily_challenge_completions_post_id_idx
  on public.swapstay_daily_challenge_completions (post_id);
create index if not exists vacation_clubs_home_resort_id_idx
  on public.vacation_clubs (home_resort_id);