-- Allow the travel-service outbound event already emitted by the app and accepted by luma-analytics.
alter table public.luma_analytics_events
  drop constraint if exists luma_analytics_events_event_name_check;
alter table public.luma_analytics_events
  add constraint luma_analytics_events_event_name_check
  check (event_name = any (array[
    'page_view','listing_view','resort_view','search','signup_start','signup_complete',
    'login','favorite','exchange_request_start','exchange_request_complete','chat_open',
    'chat_message','contact_click','listing_create','travel_service_outbound_click'
  ]::text[]));
