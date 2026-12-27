-- Ownership claims: the client cannot set or alter the verified flag or transfer ownership.
revoke insert, update on table public.ownerships from authenticated;
revoke insert (owner_id,resort_id,unit_identifier,ownership_type,purchase_reference,verified,created_at),
       update (owner_id,resort_id,unit_identifier,ownership_type,purchase_reference,verified,created_at)
on public.ownerships from authenticated;
grant insert (owner_id,resort_id,unit_identifier,ownership_type,purchase_reference) on public.ownerships to authenticated;
grant update (unit_identifier,ownership_type,purchase_reference) on public.ownerships to authenticated;

-- Week state changes must go through set_week_status and the booking/exchange RPCs.
revoke insert, update, delete on table public.weeks from authenticated;
revoke insert (ownership_id,start_date,end_date,status,created_at),
       update (ownership_id,start_date,end_date,status,created_at)
on public.weeks from authenticated;
grant insert (ownership_id,start_date,end_date) on public.weeks to authenticated;
grant select on public.weeks to authenticated;

-- Verification documents always enter as pending; clients cannot approve or rewrite them.
revoke insert, update on table public.documents from authenticated;
revoke insert (user_id,document_type,storage_path,status,created_at),
       update (user_id,document_type,storage_path,status,created_at)
on public.documents from authenticated;
grant insert (user_id,document_type,storage_path) on public.documents to authenticated;

-- Review identity and eligibility fields are immutable after creation.
revoke update on table public.user_reviews from authenticated;
revoke update (listing_id,reviewer_id,reviewed_user_id,rating,title,review,created_at,updated_at,visibility)
on public.user_reviews from authenticated;
grant update (rating,title,review,updated_at,visibility) on public.user_reviews to authenticated;

revoke update on table public.resort_reviews from authenticated;
revoke update (resort_id,reviewer_id,listing_id,rating,title,review,created_at,updated_at)
on public.resort_reviews from authenticated;
grant update (rating,title,review,updated_at) on public.resort_reviews to authenticated;

-- A review reply can be edited, but cannot be reassigned to another review or author.
revoke update on table public.user_review_replies from authenticated;
revoke update (review_id,responder_id,response,created_at,updated_at)
on public.user_review_replies from authenticated;
grant update (response,updated_at) on public.user_review_replies to authenticated;