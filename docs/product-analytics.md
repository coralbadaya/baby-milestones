# Product analytics (staff Insights)

First-party operational analytics for Yarn Trails staff. **Parents never see this.** Events fire only after cookie consent. Raw IP is a 30-day fraud/debug field, then hashed. Analytics rows are **not** included in `export_my_data`.

**Console:** [`/admin/insights`](../src/pages/admin/AdminInsights.jsx) (staff). IP lookup is **admin** only. Key insights summary at the top; per-metric **7 / 14 / 30 / 90 day** charts use `analytics_timeseries` (global header range still drives tables and KPI totals).  
**Ingest:** `POST /api/analytics` (Vercel, service role insert). Clients cannot `SELECT` `analytics_events`.  
**Rollup/scrub:** `GET/POST /api/analytics-rollup` (cron `15 1 * * *`) calls `analytics_rollup_and_scrub()`.

**Google Tag Manager** (`GTM-MNS7GQ24`) + **GA4** (`G-7E22FF9EJN`) load only after cookie consent — `dataLayer` object events + `gtag`. Full map: [`docs/ga4-gtm.md`](ga4-gtm.md).

**Vercel Web Analytics** is separate and already enabled on the nestmile project. The site loads `@vercel/analytics` on public pages (not `/admin`). It is cookieless and does not wait for the consent banner. On Hobby it keeps 1 month of page views and referrers, with no UTM breakdown. Staff Insights remains the consented product log.

Related: [`admin-portal-design.md`](admin-portal-design.md) · [`auth-membership-admin.md`](auth-membership-admin.md) · Privacy/Cookie copy in [`src/data/legalContent.js`](../src/data/legalContent.js)

---

## Who can see what

| Surface | `support` | `admin` |
|---------|-----------|---------|
| Overview 7-day KPI row | Yes | Yes |
| Insights tabs (traffic, acquisition, conversion, habit, content) | Yes | Yes |
| Country / device / `ip_hash` aggregates | Yes | Yes |
| Raw `ip` via **IP lookup** | No | Yes (last 30 days) |
| `/admin/*` page views as product traffic | Never ingested | Never ingested |

Staff `user_id`s (`profiles.role` in `admin`, `support`) are excluded from public funnel RPCs.

---

## Retention

| Data | Policy |
|------|--------|
| `analytics_events.ip` | Null after **30 days** |
| `analytics_events.ip_hash` | Kept while the row exists (HMAC of IP + day + `ANALYTICS_IP_SALT`) |
| Raw event rows | Deleted after **90 days** |
| `analytics_daily` | Kept (aggregates only) |

Salt: `ANALYTICS_IP_SALT` (Vercel/Supabase secrets — never `VITE_`). Cron auth: `CRON_SECRET`.

---

## Event allowlist

Traffic: `page_view`, `session_start`, `consent_accepted`, `consent_rejected`

Auth/revenue: `signup_view`, `signup_completed`, `login_completed`, `logout_completed`, `premium_view`, `begin_checkout` (`sku`, `billing_region` `IN`|`ROW`, `provider` `razorpay`|`stripe`; legacy `feature`/`tab` mirror), `subscribe_success` (Stripe or Razorpay webhook — not the browser), `trial_started`, `gate_hit`

Habit: `birth_date_set`, `milestone_checked` (`month` only), `first_saved` (`media_type` only)

Content: `guide_view` (`guide_slug`), `community_tab` (`tab`)

Community engagement: `community_reaction` (`tab` = `feed` | `recipes` | `tips`, `item` = post slug or recipe/tip id, `feature` = `heart` | `celebrate` | `support` on the feed, `helpful` on tips, `save` on recipes) and `community_comment` (`tab`, `item`). The comment text and author are never sent. Helpers: [`src/utils/communityTracking.js`](../src/utils/communityTracking.js).

Album and gift shop: `ui_click` (`feature` = a `data-action` token such as `open-book` or `gift-request`). Page views from those hosts use `route_key` prefixed `book:` or `gifts:`. No book id, title, or child name.

Sharing: `content_shared` (`feature` = channel `whatsapp` | `native` | `x` | `facebook` | `copy`, `tab` = `month` | `vaccination` | `feed` | `recipes` | `tips`, optional `month`, and `item` for community shares). A click on a share control, not a confirmed send. The shared URL is the public page. Do not put vaccine names, due dates, or baby names in props.

**Tagged share links.** Every link that leaves through a share control carries `utm_source` (`whatsapp` | `x` | `facebook` | `copy_link` | `share_sheet`), `utm_medium=share` and `utm_campaign` (what was shared: `community_feed` | `community_recipes` | `community_tips` | `month` | `vaccination`). A visit that comes back through the link is stored with those values like any other UTM visit and shows under **Insights → Acquisition → UTM / referrer**. Built in [`src/utils/shareLinks.js`](../src/utils/shareLinks.js). Pages keep their canonical URL, so the tags do not create duplicate pages for search.

Baby book ideas: `baby_book_idea` (`tab` = step, `feature` = idea id + creation type)

Album journey (the thread from Today through the Album, `src/journey/`): `journey_start` · `journey_stop` (`tab` = stop id: `months` | `story` | `print` | `flipbook` | `ideas` | `family` | `home`) · `journey_done` (back home) · `journey_leave` (`tab` = the stop they left from)

**Allowed `props` keys:** `month`, `guide_slug`, `sku`, `feature`, `media_type`, `tab`, `billing_region`, `provider`, `item` (a community post slug or recipe/tip id). Unknown keys are dropped. Do not send baby names, notes, photos, vaccine IDs, or birth dates.

Unknown `event_name` → `400`. `/admin` paths → skipped (`204`).

**Where staff see community engagement.** Insights → Content → *Community engagement* (likes, comments and shares per post) and *Community shares by channel*, from the `analytics_community(p_from, p_to)` function in migration `20261129120000_analytics_community_engagement.sql`. Until that migration is applied the panel says so. These counts cover only visitors who accepted analytics. The exact records are in the database and need no consent, because they are what the feed itself shows: see [`community-feature-plan.md`](community-feature-plan.md#what-is-stored-for-each-post).

---

## Client

- Consent banner always shows (first-party Insights does not require a GA ID).
- After accept: `trackPageView` / `trackEvent` dual-write to GA (if `VITE_GA_MEASUREMENT_ID` is set) and `POST /api/analytics`.
- Session id in `sessionStorage` (`yarntrailsAnalyticsSession`), 30-minute idle timeout.
- Implementation: [`src/utils/analytics.js`](../src/utils/analytics.js), [`src/utils/analyticsIngest.js`](../src/utils/analyticsIngest.js), [`src/utils/analyticsEvents.js`](../src/utils/analyticsEvents.js).
- **Local dev:** Vite serves `POST /api/analytics` via [`scripts/vite-dev-api.mjs`](../scripts/vite-dev-api.mjs) (needs `SUPABASE_SECRET_KEY` in `.env`). Production uses the Vercel function after deploy.

---

## Schema

Migration: `supabase/migrations/20260906090000_analytics.sql`

- `analytics_events` — hot log (service-role insert only)
- `analytics_daily` — staff-selectable rollups
- RPCs: `analytics_overview`, `analytics_timeseries` (daily chart series, last 90d on Insights), `analytics_top_routes`, `analytics_geo`, `analytics_devices`, `analytics_funnel`, `analytics_utm`, `analytics_entry_pages`, `analytics_gates`, `analytics_habit`, `analytics_content`, `analytics_lookup_ip` (admin), `admin_users_metrics`, `admin_user_detail` (per-user sessions + event log on `/admin/users/:id`), `analytics_rollup_and_scrub` (cron / service role)
- Migration `supabase/migrations/20260906110000_analytics_timeseries.sql` — daily counts: sessions, pageviews, signups, paid, birth_dates, milestones, gate_hits
- `admin_user_detail(p_days, p_user_id)` — parameter order is alphabetical for PostgREST; apply `20260916120000` + `20260916130000` on Supabase if the user activity page 404s the RPC
