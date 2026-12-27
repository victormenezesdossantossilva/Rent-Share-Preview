
create or replace function public.recommendation_scores(p_user_id uuid)
returns table(destination text, resort_id uuid, score numeric, reason text)
language sql
security invoker
as $$
with signals as (
  select destination, resort_id,
    sum(case
      when event_type in ('search','view_destination') then 5
      when event_type in ('view_listing','view_post') then 3
      when event_type in ('like_post','preference') then 4
      when event_type in ('request_exchange','rent_booking') then 7
      else 1 end)::numeric as score
  from public.user_events
  where user_id = p_user_id
    and created_at >= now() - interval '30 days'
    and (destination is not null or resort_id is not null)
  group by destination, resort_id
)
select destination,resort_id,score,
  case
    when destination is not null then 'Porque você demonstrou interesse em ' || destination
    else 'Porque você interagiu com este resort'
  end
from signals
order by score desc, destination nulls last
limit 20;
$$;
