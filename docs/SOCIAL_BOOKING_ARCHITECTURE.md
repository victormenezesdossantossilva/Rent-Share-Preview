# SwapStay — Social Booking Architecture

Status: implementation baseline committed to `main` on 2026-12-26.

## 1. Architecture decision

The current product is a static, mobile-first web/PWA frontend served by Cloudflare Pages, with Supabase Auth, PostgreSQL, Edge Functions, Storage and Realtime. Keep the current stack and evolve it additively.

Use a modular backend inside the existing Supabase project:
- PostgreSQL is the source of truth for listings, weeks, reservations, profiles, Club membership and credit accounting.
- Supabase Queues (pgmq) handles durable asynchronous work.
- pg_cron invokes the first-party SQL worker once per minute.
- Cloudflare Pages/CDN serves versioned static assets.
- The browser Service Worker caches only the app shell and static same-origin assets.
- Redis and Kafka are intentionally deferred until measured workload requires them.

## 2. Existing domains reused

The project already contains:
- Social: `posts`, `post_media`, `post_likes`, `comments`, `follows`, `stories`.
- Community: `swapstay_clubs`, `swapstay_club_members`.
- Marketplace: `resorts`, `ownerships`, `weeks`, `listings`, `exchange_requests`, `rental_bookings`.
- Activity and personalization: `user_events`, `user_preferences`.
- Communication: `conversations`, `conversation_members`, `messages`, `notifications`.

Do not create parallel replacements for these tables.

## 3. Event pipeline

### Sources
Database triggers enqueue events when:
- A listing is inserted or updated.
- A post is inserted.
- A week changes status or dates.

### Flow

```text
User action
  -> PostgreSQL transaction
  -> source row + app_private.social_booking_event_outbox
  -> pgmq.swapstay_social_booking
  -> pg_cron (every minute)
  -> app_private.process_social_booking_queue()
  -> app_private.refresh_listing_club_matches()
  -> app_private.club_offer_matches
  -> public.swapstay_public_club_offer_feed()
  -> Club cards in PWA
```

Queue messages contain only an outbox UUID. The outbox is the durable audit record. The worker archives successful messages, retries transient failures through the queue visibility timeout, and moves messages that exceed five deliveries to `swapstay_social_booking_dlq`.

The first worker is intentionally database-native: it avoids another paid service and does not create recursive Edge Function calls.

## 4. Match engine

`app_private.club_match_rules` stores explicit, editable rules by Club:
- `keyword`: match a keyword against listing title, description, desired regions, resort and destination metadata.
- `listing_type`: match listing type, e.g. exchange.

Scores are rule-based and bounded between 0 and 1. Matching is conservative: an offer is injected only when a configured rule matches. No fuzzy guess is presented as confirmed availability.

`app_private.club_offer_matches` stores one canonical relationship per Club/listing. The source listing remains canonical. When a listing or week is no longer eligible, its match is expired.

Public read access is through `public.swapstay_public_club_offer_feed(p_limit)` and `public.swapstay_public_club_offers(p_club_id, p_limit)`. These are SECURITY INVOKER functions. A narrowly scoped RLS SELECT policy and column-level grants expose only the match identifiers, score and status needed by the sanitized read functions; there is no public write access to matching tables. A database trigger immediately expires matches when a listing is deactivated or a week becomes unavailable.

## 5. Credit security foundation

Private tables:
- `app_private.social_booking_credit_clicks`
- `app_private.social_booking_credit_conversions`
- `app_private.social_booking_credit_ledger`

Rules:
1. The browser never supplies a trusted user ID, balance or credit amount.
2. Conversion IDs are unique per provider, preventing replay.
3. A credit ledger entry for a conversion requires an approved conversion with `signature_verified = true`.
4. Earned credits must exactly match the approved conversion amount.
5. A reversal must exactly compensate an existing earned entry.
6. The ledger is immutable; corrections are compensating entries.
7. All credit tables have RLS enabled and no direct client write access. Only the minimal match-read columns on `club_offer_matches` are exposed under an eligibility RLS policy; click, conversion and ledger data remain private.

### Click endpoint implemented
`public.swapstay_track_affiliate_click(p_listing_id, p_provider, p_idempotency_key)` is the authenticated click-recording entry point. It validates an active listing, rejects self-referrals, enforces a per-user limit of 20 clicks per minute, and returns the same click reference on an identical idempotent retry. Reusing an idempotency key for a different listing/provider is rejected. The public wrapper is SECURITY INVOKER and delegates to a private validated helper.

### Not yet connected
The ledger foundation and authenticated click endpoint are in place, but the affiliate partner's signed conversion webhook has not been implemented. This requires the provider's exact webhook contract, signature algorithm and secret. Do not mark conversions as verified or award credits until that integration is complete and tested. A click is not a conversion, and a conversion is not necessarily an approved commission.

## 6. Mobile and PWA

Implemented in `index.html`:
- Social child queries for likes, comments and media are scoped to the selected 100 feed posts instead of scanning those tables globally.
- Post media uses lazy loading and asynchronous image decoding.
- Feed cards use CSS content visibility to defer off-screen rendering work.
- Post media carousels support horizontal touch swipes while preserving vertical page scroll.
- Club cards show up to two match-driven offers.

Implemented in `sw.js`:
- Cache the static app shell and same-origin static assets.
- Network-first navigation with cached shell fallback.
- Never intercept or cache Supabase Auth, REST, Storage, Realtime or Edge Function responses.
- Preserve push notifications and notification-click navigation.

Offline snapshots:
- Public Club metadata and public matched offers are stored locally for basic read-only Club navigation.
- The signed-in user's last five booking summaries are stored under a user-scoped local key.
- Booking snapshots are cleared on sign-out.
- Offline views are explicitly read-only. New reservations, exchanges, messages, credit changes and confirmations require a server connection.

## 7. Cache and scale policy

- Cloudflare CDN: static versioned assets, icons and app shell.
- Browser cache: static assets only; no authenticated API responses.
- Feed: cursor pagination is the next backend optimization; the current UI initially requests at most 100 posts.
- Map: continue using the existing public destination-map RPC and only return aggregated markers for the viewport in the next map iteration.
- Redis: introduce only when measurements show repeated hot reads, rate-limit contention or ephemeral presence workloads.
- Kafka: consider only when event volume, replay needs or independent consumers justify operating a streaming platform.

## 8. Security boundaries

- Keep `service_role` and provider secrets out of the browser.
- Keep matching, credit and outbox tables in `app_private`.
- Keep RLS enabled on exposed tables.
- Public Club offers must pass through the sanitized read function.
- No cache is a source of truth for reservations, availability or credits.
- Partner conversion webhooks must validate signatures and idempotency before crediting.
- Minimize IP/device data and store only keyed hashes when there is a documented fraud requirement.

## 9. Operational verification

After each database deployment:
1. Confirm the migration is present.
2. Confirm both Social Booking queues exist.
3. Confirm the cron job is active at `* * * * *`.
4. Confirm listing/post/week triggers exist.
5. Run the match refresh against a known listing.
6. Confirm the public Club feed returns only active, eligible offers.
7. Confirm failed events go to the dead-letter queue after the retry threshold.
8. Run Supabase security/performance/health checks.

## 10. Remaining work before production-scale launch

- Add a server-side click endpoint with per-user rate limiting and idempotency.
- Integrate the actual affiliate provider redirect/sub-ID contract.
- Implement the signed partner conversion webhook and reconciliation process.
- Add admin tooling for Club match rules and review queues.
- Add map viewport/bounding-box query support and spatial indexes after measuring actual query plans.
- Add feed cursor pagination and load-more UX.
- Run mobile device tests, offline/reconnect tests, load tests and security tests.
- Verify Cloudflare Pages production deployment after the GitHub commits.

## 11. Performance targets

Initial engineering targets, to be measured rather than assumed:
- LCP <= 2.5 s and INP <= 200 ms at p75 on mobile.
- Feed and Club API p95 <= 500 ms.
- Map query p95 <= 700 ms.
- Match processing p95 <= 60 s in the initial one-minute worker schedule.
- Zero duplicate credit ledger entries.
- No private API responses in browser cache.


## 12. Deployment and verification record

- Database migrations applied successfully: event pipeline/credit ledger, queue worker and public Club feed, configurable Club match rules, authenticated click tracking, conversion state guard, and public API/RLS hardening.
- Both `swapstay_social_booking` and `swapstay_social_booking_dlq` queues exist.
- Cron job `swapstay-social-booking-worker` is active at `* * * * *`; recent executions returned `succeeded`.
- Listing trigger test created one outbox event inside a transaction; the transaction was rolled back after verification.
- Queue worker test processed and archived a synthetic listing event inside a transaction; the transaction was rolled back.
- Match test against the existing Porto Alto Resort listing returned three rule-based Club matches.
- Public Club feed was tested under both `anon` and `authenticated` database roles.
- Click tracking was tested with a simulated authenticated claim; the retry returned the same click reference. The test transaction was rolled back.
- Ledger guard and immutability checks passed in a rollback-only test.
- Supabase security/performance/health checks completed. No new Social Booking SECURITY DEFINER warnings remain. Existing warnings remain for leaked-password protection being disabled and four pre-existing redundant Luma RLS policy groups.
- GitHub Actions workflow `SwapStay frontend validation`, run #63, completed successfully. Its inline JavaScript parse and service-worker marker validation passed.

Cloudflare Pages production deployment was not independently confirmed in this session. A successful GitHub validation is not proof that the public site has finished deploying.
