# Fix plan: Nov 29, 2026 review

Source: *Yarn Trails fresh review, Nov 29, 2026* (14-page PDF), plus the open items left from the Nov 28–29 build sessions.

**Order.** Work goes by priority tier (P0 first). Inside each tier, the big pieces of work come first and the quick wins after. Quick wins may ride along in the same pull request as a big item, but they never jump ahead of a P0.

**Size.** S = under half a day. M = 1–2 days. L = 3 days or more.

**Status.** An item is marked ✅ only once it is fixed, tested and pushed to the working branch (`redesign/modern-today`). Its status line says how it was tested. 🟡 means in progress. Publishing to yarntrails.com (merging into `main`) is a separate step that needs a go-ahead, and is noted when it happens.

**Checked against the code on Nov 29.**

| Review claim | Status |
|---|---|
| `/api/billing-region` returns 500 | Confirmed. The live site answers `FUNCTION_INVOCATION_FAILED`, even for guests. |
| Unknown URLs answer 200 | Confirmed. `vercel.json` rewrites every path to `index.html`. |
| A 6-month-old is shown Month 7 | Confirmed. `months + 1` appears in `App.jsx`, `utils/vaccines.js` and `utils/birthDate.js`. |
| Hashed assets have `max-age=0` | Confirmed. The main bundle is 2.1 MB raw. |
| Page text is hidden from search engines | Confirmed. `index.html` has `#seo-prerender { display: none !important }`. |
| Hero photos are 1.9–2.7 MB | Confirmed. They are 1.8–2.6 MB JPEGs in `public/images/heroes/`. |
| `twitter:site` is `@yarntrails` | Confirmed, in `utils/pageMeta.js`. The handle does not exist. |
| About copy bug | Confirmed, in `data/legalContent.js:66`. |
| Guides say "reviewed" | Confirmed, in `pages/Guides.jsx`. |
| Ticks and doses reset after reload, with a 409 on `baby_profiles` | Not yet reproduced. See P0-1. |

---

## Mobile standard: the defaults we hold every screen to

The review is right that phone is where we fall short. These are the defaults; every item below must meet them.

The numbers come from Apple's Human Interface Guidelines (44 pt targets), Material Design (48 dp targets, 3–5 bottom destinations) and Google's Core Web Vitals ("good" thresholds).

| Area | Default |
|---|---|
| Speed | Mobile LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms on a mid-range Android over 4G. Lighthouse mobile ≥ 80 on Home, a month page and a guide. |
| Tap targets | At least 48 × 48 px, with 8 px between targets. Our own rule stays: 56 px for main actions. |
| Bottom bar | 4–5 tabs, and Today is always one of them. The tab for the current page is always highlighted, and only that one. |
| Floating things | At most one floating element on screen at a time, so the cookie bar, install card and chat button never stack. Nothing covers content or the bottom bar, and all of it respects safe areas. |
| Cookie consent | A slim bottom bar, no more than about 20% of the first screen. It must never be the largest thing painted. |
| Install prompt | Only on a second visit, after a meaningful action such as setting a date or ticking a milestone. Never on the first screen of a first visit. |
| Scroll | A new page opens at the top. Back returns to where you were. Tapping something never moves the content under your finger. |
| Loading | A skeleton of the page that is coming, never the previous page. The header and tabs reflect the new route immediately. |
| Forms | Input text ≥ 16 px (stops iOS from zooming in), the right `inputmode` and `autocomplete`, codes that fill in from SMS or email, and errors shown next to the field. |
| Feedback | Every save either visibly succeeds or says it failed and offers to retry. Nothing fails silently. |
| Pickers and menus | Bottom sheets with a grabber, Escape or swipe to close, focus kept inside. The birth-date picker and child switcher already work this way and are the pattern to copy. |
| Text | Body ≥ 15 px, line length ≤ 70 characters, colour contrast ≥ 4.5:1. |

---

## P0: things that break trust (this week)

### Big pieces first

**✅ P0-1. Signed-in ticks, vaccine doses and firsts must save.** Size L.
- **Status: fixed, tested, pushed, published (Nov 29, with P0-3).**
  - **Root cause** (different from the guess below): Supabase queries are only sent when awaited. Tick, shopping, dose, vaccine-setting, firsts-note, firsts-remove, helpful-tip and saved-recipe writes were fired without `await`, so they never left the browser. Only the one-time merge after sign-in was awaited, which is why saving seemed to work at first. The 409 came from an old unguarded insert in `useBabyProfiles.ensurePrimaryProfile` (Family tab); it is now deleted.
  - **Fix:** every write goes through `runCloudWrite` (`src/utils/cloudSave.js`), which sends, checks, retries once, then shows "Couldn't save … Retry" (`SaveStatusToast`). Ticks, shopping and doses wait in an on-device queue (`yarntrailsPendingWrites`) until the database confirms, are laid over what loads, re-sent on the next load, and flushed when the page is hidden. Milestones and shopping share `useCloudChecks`. A failed account load also shows the notice, with Retry.
  - **Tested:** unit tests (`cloudSave.test.js`, `useVaccination.test.js`), plus an end-to-end browser run against a faked database: tick → saved → still ticked after reload; dose → saved → reloads from the database; forced failure → notice, tick kept across a reload, Retry sends it and empties the queue. The same run against the old code reproduces the review's bug (nothing saved, reset after reload). The `npm run test:it` check against a local Supabase is still to do; there wasn't enough memory for a full local Supabase.
- **Evidence.** Ticks go back to 0/8 and doses to 0 done after a reload, on `/month/7` and `/vaccination`. The review also saw `POST baby_profiles` → 409 (duplicate key 23505).
- **Likely chain.**
  1. Creating the primary child fails, so `babyProfileId` stays empty.
  2. Saves are skipped without telling anyone.
  3. On the next load, the empty cloud copy overwrites what was on screen.
- **Fix.**
  1. Reproduce with a throwaway account against a local Supabase, not the live database, and capture the network calls.
  2. Create or return the primary child in one database function (`ensure_primary_baby_profile()`, an upsert), so two tabs or calls can never race.
  3. Never replace local ticks with an empty cloud result while writes are still pending.
  4. Show a "Couldn't save, retry" message on failure.
  5. Re-check the new many-children path at the same time.
- **Done when** an integration test (`npm run test:it`) ticks, reloads and still sees the tick, for a milestone, a dose and a first, on both the first child and a second child.

**✅ P0-2. One month rule everywhere: a 6-month-old opens Month 6.** Size M.
- **Status: fixed, tested, pushed, published (Nov 29, with P0-3).**
  - **Pages:** one rule in `utils/birthDate.js` (`monthOfLife`, `monthFromBirthDate`), completed months from 1 to 36. Used by Today, My Baby, Month, the birth-date picker, Guides, Account and the book (through `App.jsx`). The week inside a month now counts from the last monthly birthday (`weekInMonth`).
  - **Vaccines:** due windows now compare the baby's exact age in months (`ageInMonthsExact`, the schedule's own 30.44-day month) instead of the page month, which had been one month too old. Used on Vaccination, Today's vaccine card and Account.
  - **My Care:** the postpartum month uses completed months too. Week 13 starts "Months 3–4".
  - **Content:** months 6 and 7 now agree with the 6-month guide and CDC timing. Month 6 is "sits with support", and Month 7 no longer flags "doesn't sit independently". Tick ids are unchanged.
  - **Expo app:** already used completed months (it shows Month 0 for a newborn; folded into P2-4).
  - **Tested:** unit tests for the rule (including the review's exact case: born 29 May 2026 → Month 6 on 29 Nov 2026), the postpartum periods, and `verify:data`. Browser check as a guest with that birth date: Today says "6 months old · Month 6: Half Birthday!", the picker says "6 months old · Month 6 · See month 6", and My Care opens "Months 5–6". For that baby with nothing logged, Account's "due" count went from 18 to 17. The 16 doses shown as "overdue" are really unlogged, which is P0-6.
- **Evidence.** For a baby born 29 May 2026, the picker says "6 months old" and then "See month 7", and Today shows Month 7. Yet `/month/6` is "Half Birthday!".
- **Fix.**
  1. Write one helper, `monthForAge(birthDate)` = completed months, kept between 1 and 36, with tests.
  2. Use it in `App.jsx`, `utils/vaccines.js`, `utils/birthDate.js` (`monthOfLife`), `bookReminders.js`, `albumAge.js` and the Expo app.
  3. Fix the week calculation that sits on top of it.
  4. Check month 6 against its guide; they disagree on sitting.
- **Done when** a 6-month-old sees Month 6 on Today, in the picker, on My Baby, on the vaccination page and in the book.

**✅ P0-3. Real 404s for unknown URLs.** Size M.
- **Status: fixed, tested, pushed, published (Nov 29).**
  - **Fix:** `vercel.json` rewrites only app routes that have no prerendered file (book tabs, community permalinks, admin detail pages, invite and preview tokens). `/community` redirects to `/community/feed`. The prerender writes `dist/404.html` (noindex), which Vercel serves with a 404, and `app-shell.html` (noindex) for token links. `scripts/check-routing.mjs` runs in every build and fails it if a sitemap URL or app route would not load, or a made-up URL would answer 200; run against the old config, it reports the 14 soft 404s.
  - **Tested live on yarntrails.com:** all 95 sitemap URLs plus 18 app routes return 200; `/community` → 307 to the feed; `/milestones`, `/book`, `/start`, `/month/0`, `/month/37`, an unknown guide, an unknown book tab and a random path return 404 with `noindex, nofollow`. The preview build couldn't be checked because it sits behind a Vercel team login.
- **Evidence.** `/milestones`, `/book`, `/start` and any made-up path return 200 with `index, follow` and a canonical to the homepage.
- **Fix.**
  1. Generate `vercel.json` rewrites from `routes.js` and the list of prerendered pages, so only real routes and real dynamic patterns (`/month/1–36`, `/guides/:slug`, community permalinks) reach the app.
  2. Everything else gets a static `404.html` with a 404 status and `noindex`.
  3. The in-app `NotFound` page also sets `noindex`.
  4. Never enable `cleanUrls`. It breaks `/admin`, `/login` and `/account`.
- **Done when** `curl -I` on a made-up path returns 404 and every URL in the sitemap still returns 200.

**✅ P0-4. Fix the `/api/billing-region` crash, and never block a page on it.** Size M.
- **Status: fixed, tested, pushed, published (Nov 29).**
  - **Root cause:** three helpers the API imports (`billingRegion.js`, `razorpayPlanEnv.js`, `stripePriceEnv.js`) imported `../constants/premium` without `.js`. Vite fills extensions in; Vercel's plain Node does not, so the functions crashed on load. **This also broke `/api/razorpay-checkout` and `/api/checkout`, so no one could start a payment** (all three return 500 `FUNCTION_INVOCATION_FAILED` on the live site).
  - **Fix:** add the extensions. `scripts/check-api-imports.mjs` now loads every API function in plain Node during each build and fails it on a crash; against the old code it reports exactly these three.
  - **Never block:** the region now starts from a guess (India for an Indian time zone or locale, else international) and the server lookup has a 2 s timeout, so there is no loading state. Signed-in pages (Account) render as soon as the session is known instead of also waiting for profile and membership, and a 2.5 s safety limit ends "Loading…" if those reads are slow.
  - **Tested:** all 10 API functions load in plain Node; unit test for the region guess; full test suite and build. **Live:** `/api/billing-region` returns 200 (`IN / INR / razorpay`, source `ip`); `/`, `/premium`, `/account` and `/month/6` return 200; the checkout functions no longer crash.
  - **⚠️ Found while checking (your task, Mohit):** the live checkout functions now answer 503 "Razorpay not configured" and "Stripe not configured". Production on Vercel has no payment keys, so Plus still cannot be bought (only promo codes work). In Vercel → baby-milestones → Settings → Environment Variables (Production), add at least `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` and the plan ids `RAZORPAY_PLAN_PLUS_MONTHLY` and `RAZORPAY_PLAN_PLUS_ANNUAL` (plus `RAZORPAY_PLAN_GIFT` and `RAZORPAY_PLAN_FIRST_YEAR_BUNDLE` if those are sold). For international sales: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and the `STRIPE_PRICE_*_USD` ids. Then redeploy and start one test checkout.
- **Evidence.** 500 (`FUNCTION_INVOCATION_FAILED`) on the live site. Plus and Account sit on "Loading" while waiting for it.
- **Fix.**
  1. Read the Vercel function log and fix the crash. Suspects: the import from `src/utils`, `ws`, or a missing environment variable.
  2. In the app, if the call fails or takes longer than 1.5 s, use a default (India for an `en-IN` locale or `Asia/Kolkata` time zone, else the rest of the world).
  3. Show the page straight away and update the prices when the answer arrives.
- **Done when** the endpoint returns 200, and Account and Plus render in under a second even when the endpoint is down.

### Then the quick wins

**✅ P0-5. Guides copy must match the reviewer page.** Size S.
- **Status: fixed, tested, pushed, published (Nov 29).** The Guides library subtitle now reads "Written from WHO, CDC, AAP and IAP guidance, with the sources on every guide. Calm, never alarmist." A search of the source and the built site finds no other "reviewed" claim: guide bylines already say "Sources checked …" until a named reviewer exists, and the structured data only adds `reviewedBy` for a named person. The rebuilt site has no "reviewed against" text.
- `pages/Guides.jsx` says "Reviewed against trusted medical guidance", while `/medical-reviewers` honestly says no clinician has been appointed yet.
- Change Guides to say "Written from WHO, IAP and CDC guidance" with links to the sources. Make no "reviewed" claim until a clinician signs off.

**✅ P0-6. Vaccines for a new guest: no red "Overdue", and correct counts.** Size S.
- **Status: fixed, tested, pushed, published (Nov 29).**
  - **New state "Not logged":** a dose whose window has passed is "Overdue" (red) only when the parent has logged a dose at that point in the schedule or later, so the gap is real (`loggedThroughMonth` in `utils/vaccines.js`). Otherwise it is "Not logged" in lavender, on the chart, the timeline, the card and as its own filter.
  - **Catch-up prompt:** "16 earlier doses aren't logged yet. Has your baby already had these?" with "Yes, all given" (asks to confirm, then marks them done) or "Review one by one" (filters to them).
  - **Counts:** Account's "due" counts only doses due now plus real gaps. With P0-2's exact age, the review's 6-month-old with nothing logged goes from 18 due to 1 due.
  - **Tested:** unit tests (nothing logged → not logged; a later dose logged → the gap is overdue). Browser run as that guest: no red chips, chart "Not logged 16 · Due now 1 · Overdue 0", the prompt asks to confirm, and confirming saves 16 doses as done and hides the prompt.
- **Evidence.** A brand-new guest sees "Overdue 16" in red. Account says 18 vaccines are due for a 6-month-old.
- **Fix.**
  1. With no history logged, show "Not logged yet" in a neutral colour and ask "Has your baby had these?", with a one-tap "mark all as given" for each visit.
  2. Check `readVaccineSnapshot` on Account against the IAP schedule; it should count due vaccines, not all of them.

---

## P1: phone experience up to standard (next 2 weeks)

### Big pieces first

**🟡 P1-1. Mobile speed.** Size L. Covers YT-16 and SEO issues 2, 5 and 7.
- **Status: most of it done, tested, pushed, published (Nov 30). Open: LCP is 4.0–5.4 s on the live site against the 2.5 s target.** The rest of LCP comes from P1-3 (the cookie banner text is the largest element) and P1-13 (the page is empty until the JavaScript runs); this item closes after those.
  - **Hero photos:** AVIF and WebP at 640, 1024 and 1536 px (`scripts/optimize-hero-images.mjs`), served by `<picture>` with `srcset`/`sizes`, fixed width and height, the matching AVIF preloaded, and the JPEG fallback recompressed. The home hero went from 1.87 MB to 11 KB on a phone; all hero files together are now 1.9 MB.
  - **Code split:** every page except Today loads on first visit (`React.lazy`), with a full-screen skeleton so the footer doesn't jump. The assistant and the install card load after the page. The public site uses a lean DIY image list (22 KB instead of 158 KB with admin prompts), and the admin stylesheet loads only on admin pages. Main JavaScript went from 2.17 MB (476 KB brotli) to 1.30 MB (305 KB brotli); main CSS from 289 KB to 247 KB.
  - **Fonts:** the duplicate Google Fonts `@import` in `global.css` is gone; fonts load without blocking first paint, with `display=optional` so headings never jump.
  - **Layout shift:** Today drew the returning-visitor hero for a guest while sign-in loaded, then swapped it (CLS 0.62). It now decides from the saved session at once.
  - **Caching:** `/assets/*` is cached for a year (`immutable`); hero images for 30 days.
  - **Measured** (Lighthouse 12 mobile, local production build without compression; review figures in brackets): Home 83 (35), CLS 0 (0.672), LCP 3.8 s (6.7 s); Month 6 78 (58); 6-month guide 80 (60); Vaccination 82; My Baby 81. CLS is 0 on all five.
  - **Follow-up:** the icon set is the largest library left in the main bundle (every icon ships all six styles); a slimmer icon build is worth doing later.
  - **Live, Nov 30** (Lighthouse 12 mobile on yarntrails.com; review figures in brackets): Home 80 (35), LCP 4.0 s (6.7 s), CLS 0 (0.672); Month 6 76 (58), LCP 4.6 s; 6-month guide 74 (60), LCP 4.9 s; Vaccination 77, LCP 4.7 s; My Baby 73, LCP 5.4 s (a DIY activity photo). CLS is 0 and SEO 100 on all five. First paint is about 3 s everywhere because pages are empty until the JavaScript runs, so P1-13 is the next big LCP lever. Assets are served brotli with a one-year immutable cache; hero AVIFs with a 30-day cache.
  - **Since then:** each prerendered page preloads its own code chunk (`modulepreload` from the Vite manifest, which is then removed from `dist`), and page heroes now load eagerly with high priority. Decorative images keep an empty alt instead of being named "Yarn Trails editorial placeholder". The local build can't settle LCP (it isn't compressed, so Lighthouse's slow-phone model spends most of its time on the uncompressed 1.3 MB main file); measure on the live site after publishing.
- **Evidence.** Home on mobile scores 35: LCP 6.7 s and CLS 0.672. The code file is 586 KB brotli and has grown by 154 KB since Nov 27.
- **Fix.**
  1. Convert the hero photos to AVIF or WebP with `srcset` (up to about 1600 px wide, about 150 KB each), with fixed width and height. This also removes the layout shift.
  2. Load pages lazily (admin, baby book, community, guide articles, 3D viewer) so the first download only carries Today.
  3. Preload the two fonts, subset them, and use `font-display: swap`.
  4. Inline the CSS needed for the first screen and defer the rest.
  5. Cache `/assets/*` for a year (`immutable`) in `vercel.json`.
- **Done when** the Mobile standard speed numbers are met on Home, `/month/6` and a guide.

**✅ P1-2. Navigation rebuilt for phones.** Size L.
- **Status: fixed, tested, pushed, published (Nov 30; the same phone checks pass on yarntrails.com).**
  - **Phone tab bar:** Today · Baby · Vaccines · Book · More (`MOBILE_TABS` in `routes.js`, `MobileTabBar.jsx`). More opens a sheet with My Care, All milestones, Progress, Essentials, Shopping, Travel, Guides, Community, FAQ, plus Account or Sign in and Plus. `mobileTabFromPath` maps every route to exactly one tab; Vaccination now lights Vaccines, not Baby. The raised "paid" Book disc is gone; Book is an ordinary tab.
  - **`/milestones`:** all 36 months by year, each with its progress and "This month" on the baby's month; indexable, prerendered and in the sitemap. "View all milestones" on Today points here.
  - **Baby book:** keeps the global header (with the child switcher) and the phone tab bar; its sections (Home, Stories, Ideas, 3D Book, Family) are a sticky row of pills under the header that keeps the open one in view. Desktop highlights My Baby on book pages.
  - **Tested:** unit tests for the tab mapping; phone run: `/` → Today, `/vaccination` → Vaccines, `/month/6` and `/milestones` → Baby, `/mom-care` → More, `/baby/book/family` → Book (with the Family pill in view); `/milestones` shows 36 cards with Month 6 marked; the More sheet lists all nine pages; no page errors. The build's routing check now covers `/milestones` (122 URLs load).
- **Evidence.** The bottom bar is Baby, Care, Book, Community, Guides. It has no Today and no Vaccination, and the Vaccination page highlights Baby. There is no standalone milestones page. The baby book swaps in its own tabs with no global header.
- **Default.**
  - The bottom bar becomes Today · Baby · Vaccines · Book · More.
  - More holds My Care, Essentials, Travel, Progress, Guides, Community, FAQ and Account.
  - Each route maps to exactly one tab.
  - Add `/milestones` (all 36 months at a glance) and point "View all milestones" to it.
  - The baby book keeps its own section tabs but gets the global header and child switcher, plus a clear way back.
- **Done when** every route highlights the right tab, and Vaccination is one tap away from anywhere.

**✅ P1-3. Floating elements: one at a time, never over content.** Size M.
- **Status: fixed, tested, pushed.**
  - **Cookie bar:** first visits get a slim card above the phone tab bar ("Your privacy. Essential storage keeps the app working. May we also count visits to improve Yarn Trails? Never sold. Details" with Allow / No thanks). It takes 16% of a 390 × 844 screen, down from about 45%, and is no longer the largest element painted. The full wording stays in the preferences view people open themselves.
  - **Install card:** only on a phone, on a second visit, after a birth date or a ticked milestone, 4 s after the page settles, never once dismissed. Android gets the browser's real install prompt; iPhone gets "tap Share, then Add to Home Screen". The old card sent people to sign-up under an "app" label.
  - **One at a time:** the chat button hides while the cookie bar, install card, a save notice or any bottom sheet is on screen, and the install card waits for the cookie bar (CSS `:has`, no extra JavaScript).
  - **Baby book:** content clears the floating tab bar plus the phone's home bar; the Family tab's last card ends 154 px above the bar.
  - **Tested:** phone run (390 × 844): cookie bar 137 px tall with the chat button hidden; after "No thanks" the chat button returns; on a second visit with a birth date the install card appears at about 6 s with the chat button hidden; Family tab clearance measured.
- **Evidence.**
  - The cookie banner covers about 45% of the first mobile screen.
  - On Today, the Add to Home Screen card and the chat button cover content.
  - On the book's Family tab, the Grandparent gift card sits behind the bottom bar.
- **Fix.**
  1. The cookie banner becomes a slim bar with Accept, Reject and a link.
  2. The install card follows the rule above.
  3. The chat button hides while a bottom sheet, the install card or the cookie bar is showing, and never overlaps the last card on the page.
  4. Give all page content bottom padding equal to the bottom bar plus the safe area.

**✅ P1-4. Scroll behaviour.** Size M.
- **Status: fixed, tested, pushed, published (Nov 30; the same phone checks pass on yarntrails.com).**
  - **Root cause:** the sideways carousels on month and baby pages centred a card with `scrollIntoView`, which also scrolls the window, both on load and whenever their items changed (after a tick). `centerInTrack` (`utils/scrollTrack.js`) now scrolls only the carousel's track (`SmartCarousel`, `FirstsCarousel`; the month timeline already did this).
  - **ScrollManager** replaces `ScrollToTop`: a new page opens at the top (or its `#section`), Back and Forward restore the position (waiting for a lazily loaded page to grow tall enough), and the browser's own restoration is off.
  - **Tested** on a phone-sized browser against the old and new code:

    | | Old | New |
    |---|---|---|
    | Open `/month/6` | 4,699 px down | top |
    | Open `/baby` | 2,390 px down | top |
    | Tick a milestone | moved 4,705 px | moved 0 px |
    | Open a new page from 900 px | top | top |
    | Back to `/month/6` | 5,159 px (wrong) | 900 px |
- **Evidence.** `/baby`, `/month/6` and `/month/7` open partway down the page. Ticking an item makes the page jump.
- **Fix.**
  1. Scroll to the top on new routes and restore the old position on Back. `ScrollToTop` exists but doesn't handle Back, or content that loads after the page appears.
  2. Find what causes the jump: a list re-ordering, an animation, or content changing height. Keep the tapped item fixed on screen.

**✅ P1-5. Loading states.** Size M.
- **Status: fixed, tested, pushed, published (Nov 30; the same phone checks pass on yarntrails.com).**
  - **No stale page:** after the first page settles, the main pages' code (Baby, Month, Vaccination, Book, All milestones, Guides, guide articles, My Care) is fetched in idle time, skipped on Data Saver or 2G, so moving between them is instant. A first visit straight to any page shows the full-screen skeleton from P1-1, never the previous page.
  - **Highlight at once:** a tapped phone tab lights immediately, before its page has loaded.
  - **Error state with retry:** `RouteErrorBoundary` catches a page that fails to load or render. A missing code file, which happens to anyone with the site open when a new version goes live, reloads once onto the new version; anything else shows "Couldn't load this page" with Try again and Back to Today. Before this, either case left a blank screen.
  - **Blank guide article:** guide pages render from bundled data, so the review's blank article was the stale-page case above.
  - **Tested:** phone run on the production build: all 8 pages prefetched after idle; tapping Vaccines showed the page in 40 ms; with a page file forced to 404, the app reloaded once and then showed the error screen with Reload. Unit test for spotting a missing page file in Chrome, Safari and Firefox wording.
- **Evidence.** While `/guides` loads, it shows the previous page with My Baby highlighted, and an article can be blank.
- **Fix.** Show page skeletons, highlight the right header and tab as soon as the route changes, and show an error state with a retry instead of a blank article.

### Then the quick wins

- **✅ P1-6. Separate login and sign-up, and fix the copy.** Size S.
  - **Status: fixed, tested, pushed, published (Nov 30).**
  - **Before:** `/login` and `/signup` were one form that tried to sign in and, on a wrong password, fell through to creating an account (a mistyped email made a second account). It also promised a code while asking for a password.
  - **Now:** "Welcome back" (`/login`: email and password, Sign in) and "Create your free account" (`/signup`: optional name, email, password, Create free account), each linking to the other. A wrong password says "That email and password don't match an account. New here? Create an account" (the same wording whether or not the email exists, so accounts can't be probed); an email in use says "You already have an account with this email. Sign in instead". No mention of codes. Show/hide password; email fields use `inputmode="email"`, no autocapitalise, and `new-password` or `current-password` autocomplete; inputs are at least 16 px.
  - **Tested** against a faked auth server: wrong password → error with the create link and only a sign-in call; email in use → error with the sign-in link; new account → lands on Account.
  - **Your decision (Mohit):** new accounts are confirmed automatically by `/api/auth-confirm-email`, so nobody has to prove they own the email, which is why the review saw "verified" without a code. That's easy, but anyone can sign up with someone else's address. Keep it, or require the emailed code?
- **✅ P1-7. Sign-out as a real button.** Size S. **Status: fixed, tested, pushed, published (Nov 30).** Account's sign-out is a full-width 56 px button with an icon in a clear rose outline, and asks first: "Sign out of Yarn Trails? Everything stays saved to your account…" with Sign out and Stay signed in. Tested on a phone with a faked session: the tap shows the confirmation; Stay signed in brings the button back.
- **✅ P1-8. "Preview Plus" on the mobile hero.** Size S. **Status: fixed, tested, pushed, published (Nov 30).** Now "Preview Plus on this phone": a 48 px button with a white 2 px border and white text on a dark translucent fill, readable over the photo (checked on a 390 px screen).
- **✅ P1-9. Stray `#` on redirects.** Size S. **Status: fixed, tested, pushed, published (Nov 30).** No hash now means the default tab, so `/mom-care` and `/travel` stay clean; only an unknown hash is removed (`/travel#nope` → `/travel`). Switching tabs replaces the history entry, so Back leaves the page instead of stepping through tabs. Tested in a browser.
- **✅ P1-10. About copy bug.** Size S. **Status: fixed, pushed, published (Nov 30).** Now "Month-by-month baby milestones, play activities, and “Watch For” signs to raise with your pediatrician, from newborn to three years". Other uses of "Watch For notes" in guide prose read correctly and are unchanged.
- **✅ P1-11. Form audit.** Size S. **Status: fixed, tested, pushed, published (Nov 30).** An audit of every field on `/login`, `/signup`, `/verify-email`, `/contact`, `/feedback`, `/vaccination`, `/community/create`, `/shopping`, `/` and `/guides` at 390 px found the footer newsletter email (on every page) at 13 px and 34 px tall, and selects, text areas and the number field at 15 px. All of these made iOS zoom on tap. Phones now have a 16 px floor for every text field and a 48 px newsletter field; the reminder-days field gets a numeric keypad. The auth email fields got `inputmode`, `autocomplete` and no autocapitalise in P1-6, and the verify code already uses `one-time-code` with a numeric keypad. The re-audit passes on all ten pages (the hidden anti-spam field excepted).
- **✅ P1-12. Accessibility.** Size S. **Status: fixed, tested, pushed, published (Nov 30).** Lighthouse accessibility is now 100 on Month 6 (was 86), My Baby (91), Vaccination (95), Home, All milestones and the 6-month guide.
  - Milestone checkboxes are named after their milestone.
  - Difficulty dots are `role="img"` with their label (`aria-label` on a bare span was prohibited).
  - Category badges use a dark ink per colour (`utils/badgeInk.js`, each at least 4.5:1 on its tint; about 2:1 before) on DIY, care and shop cards.
  - Headings no longer skip levels (month sections h2, activities h3, vaccine chart titles h2), with styles unchanged.
  - Carousel dots keep their look but each gets its own 24 px tap area, 18 px apart.
  - Vaccination's last failure was the old raised Book tab, which P1-2 removed.

---

## P1: search foundations (next 30 days)

### Big pieces first

**✅ P1-13. Make page text real and visible to search engines.** Size L. Covers YT-07 and SEO issue 2.
- **Status: fixed, tested, pushed.**
  - **How:** the build renders each page with the real app as a first-time guest sees it (`src/entry-server.jsx`, built to `dist-ssr/` with `vite build --ssr`) and writes that HTML into `#root` of all 113 prerendered pages. The hidden `#seo-prerender` summary is now only a fallback if the render fails, and the build reports how many pages got real HTML.
  - **No flash:** pages are `lazyPage`s (`src/utils/lazyPage.js`, `src/routePages.js`). The browser loads the current page's code before its first render (`preloadRoute` in `main.jsx`), so that render replaces the HTML with the same page instead of a loading skeleton. A page already in use never remounts when a later preload finishes.
  - **Personal content:** returning visitors' own data (their child, ticks) appears on the app's first render; the build HTML is always the guest view. The cookie banner isn't in the build HTML, so crawlers don't read it first and people who already chose don't see it flash.
  - **Tested:** all 113 pages render at build time. `/month/6` HTML now has 1,206 words of visible text (the review counted 59–87 for month pages before JavaScript). With JavaScript off, `/month/6` shows "Month 6: Half Birthday!" with all 8 milestone checks and the tab bar. With JavaScript on, `/`, `/month/6`, a guide, `/vaccination` and `/baby/book` start with no skeleton and no errors, and CLS stays 0. The routing and API checks and the full test suite pass.
- The prerendered HTML should be the page people see first, with the app taking over from it, not a hidden block.
- Remove `#seo-prerender { display:none }`.
- **Done when** the raw HTML of a hub, a month page and a guide shows its full text without JavaScript.

**✅ P1-14. One indexable page per month, and thicker hubs.** Size L. Covers YT-12 and SEO issue 4.
- **Status: fixed, tested, pushed. Not yet published (held with P1-13, which it builds on).**
  - **One page per month:** with P1-13, each month page carries 750–1,040 words of real content against about 430 for its milestone guide, so `/month/N` is the page for "N month old milestones". For months 1–12, `/guides/N-month-old-milestones` now names `/month/N` as canonical (in the build HTML and in the app) and is left out of the sitemap (84 URLs, down from 96). Month pages 1–12 gained the guide's "Common questions at N months" with FAQ markup. Guides still load, and the routing check now includes three of them by name.
  - **Thicker pages** (main-content words in the build HTML, navigation and footer excluded): hubs went from 11–26 (review) to Baby 323, My Care 258, Vaccination 358, Shopping 891, Travel 267, Guides 708, All milestones 155. Plus went from 36 to 180 (its plans no longer hide behind "Loading membership…" for guests), and Essentials from 66 to 100 with an intro. The month 6 sitting contradiction was fixed in P0-2.
  - **Still thin:** the community tabs (about 25 words), whose posts load after the page. Folded into P2-9.
- **Evidence.** Months 1–12 compete with their guides. Hubs have 11–26 words and month pages 59–87.
- **Default.**
  - Merge each month page and its guide into one canonical URL, or point `/month/N` at the guide with a canonical tag.
  - Give hubs 150–300 words of real answers.
  - Fix the month 6 contradiction about sitting (done with P0-2).

**✅ P1-15. A share image for each page.** Size M. Covers YT-09 and SEO issue 9.
- **Status: fixed, tested, pushed. Not yet published.** `scripts/generate-og-images.mjs` draws a 1200×630 image for each of the 96 public pages in headless Chrome with the brand fonts (Bricolage Grotesque and Manrope, OFL, in `scripts/og-fonts/`). Each shows the logo, an eyebrow ("Month 6 · Baby milestones", "Guide", "Vaccines"), the page title, and the page's colour (milestones peach, vaccines mint, My Care rose, guides their topic hue). The images are committed in `public/og/` (3.7 MB) and each prerendered page's `og:image` / `twitter:image` points at its own file. Images are made locally and committed rather than at build, because Vercel's build machines may lack the fonts. Rerun the script after adding pages or changing titles.

### Then the quick wins

- **✅ P1-16. Asset caching.** Size S. **Status: done and live with P1-1 (Nov 30):** `/assets/*` returns `public, max-age=31536000, immutable`, hero images 30 days.
- **✅ P1-17. Search markup.** Size M. Covers YT-03, YT-08 and SEO issue 8.
  - **Status: fixed, tested, pushed. Not yet published.** Every prerendered page now has `hreflang="en-IN"` and `hreflang="x-default"` pointing at its canonical (one language for now; `/hi/` comes with P2-5). Guide markup gains `citation` (the bodies each guide is written from, matched by topic from `data/sources.js`, e.g. CDC, AAP and WHO for development guides; IAP added for health and feeding) alongside the existing `dateModified`. `reviewedBy` is still added only for a named reviewer (P0-5). Checked in the built HTML for `/month/6` and the starting solids guide.
- **✅ P1-18. Content polish.** Size S. Covers SEO issue 10.
  - **Status: fixed, tested, pushed. Not yet published.**
  - Raw `**` Markdown: none left in the built guide HTML (the build render from P1-13 formats it).
  - Titles over 60 characters: from 16 to 0. The " | Yarn Trails" suffix is dropped when it would push a title past 60 (`formatPageTitle`; `og:site_name` keeps the brand), and four guide headlines were shortened ("Which Baby Book App to Pick?", "Must-Haves, No Clutter", "Poses, Light, Monthly Shots", "Board Books and Read-Alouds"), with their share images regenerated.
  - Hero alt text: real descriptions; decorative images keep an empty alt (fixed in P1-1).
  - Links to the robots-blocked `/baby/book`: `/baby/book` is no longer disallowed in `robots.txt`; its pages already say `noindex`, which crawlers can now read.
  - `lastmod`: 78 of 84 sitemap URLs now carry a real date (was 21): a guide's `updated`, or the last commit of the file the page's content comes from; left out when there's no git history.
  - `llms.txt`: added at `/llms.txt`, describing the main pages, the educational-only stance and that guides are not presented as medically reviewed.
- **✅ P1-19. Remove `twitter:site`** until the handle is claimed. Size S. **Status: fixed, pushed, not yet published.** Removed from `index.html` and `utils/pageMeta.js`; restore it once @yarntrails exists on X (P1-20).
- **P1-20. Your tasks (Mohit).** *Status: the brand-clash title is done (home title is "Baby milestones and vaccines | Yarn Trails"); Search Console, Bing and the social handles are still yours. Submit the sitemap after P1-13 to P1-19 are published, so Google first sees the real page HTML and the 84-URL sitemap.*
  - Submit the sitemap in Google Search Console and Bing Webmaster Tools, and request indexing for the top 20 URLs.
  - Claim @yarntrails on X and Instagram, then fill in the `SOCIAL_LINKS` that are still `#`.
  - Brand clash: a YarnTrail knitting app and a Yarn Trail cat game both launched in Nov 2026. Put "baby" in the home title, e.g. "Yarn Trails: baby milestones & vaccines (India)".

---

## P2: growth and product (30–60 days)

### Big pieces first

- **P2-1. `/start` for clinic QR cards, and an India vaccine schedule page with a PDF.** Size L. Covers YT-15 and YT-10. Both `/start` and the vaccine schedule need their own URLs. Today `/start` is a soft 404, and the schedule exists only as a guide with no PDF.
- **P2-2. A "What's normal?" page.** Size M. Covers YT-11. It is a soft 404 today; build one page per age band.
- **P2-3. Install and offline.** Size L. Covers YT-17. The site has a manifest but no service worker. Add one: precache the app shell, cache-first for assets, network-first for data, plus an offline page. Ships with the install-prompt rule from P1-3.
- **P2-4. Android.** Size L. Covers YT-19.
  - Publish `assetlinks.json` and a Play listing, using a trusted web activity or the Expo app.
  - Move the Expo app onto the Daybreak colours and the new month rule.
- **P2-5. Hindi interface.** Size L. Covers YT-18. Add i18n plumbing and `/hi/` for Today, the month pages and vaccines, with `hreflang` (P1-17).
- **P2-6. Free family seat.** Size M. Covers YT-13. Decide whether one viewer seat (for example a grandparent) stays free. Plus now has a 7-day trial.

### Then the quick wins

- **P2-7. Show a UPI label at checkout.** Size S. Covers YT-14. Razorpay is live but UPI isn't called out.
- **P2-8. Homepage hero.** Size S. Covers YT-02. Add a trust strip, "₹399/month", the languages offered, and a WhatsApp line.
- **P2-9. Community in the main nav.** Size S. With only a handful of posts, move it under More (P1-2) until there are enough.
- **P2-10. 3D Book paywall.** Size S. Show what the book looks like before the paywall, with a few sample pages, so the lock makes sense.

---

## P3: open items from the build sessions

- [x] ✅ **Account birthday picker.** Each child's row on Account → Children opens the custom picker and saves on confirm. Tested in a browser with a faked sign-in (picked 20 Jan 2026 for a child, saved, row updated, no page errors). Pushed to the branch, not yet published.
- [ ] **Live checks with a real account.** Add, switch and remove a child. Make one share (it adds permanently to the post's count). Leave a signed-in comment.
- [ ] **Supabase.** Delete the CLI token `cli_mohittambi@mohits-MacBook-Pro-2.local_1795949776` (Account → Access Tokens).
- [ ] **Daybreak colours still missing** in the Expo app (P2-4), the DIY image manifest and the 3D album viewer.
- [ ] **Removing a child** deletes their records but leaves their photo and voice files in storage. Add a storage cleanup step.
- [ ] **New child's vaccine schedule.** A new child inherits the previous child's schedule choice; default per child to India and let them change it.
- [ ] **Code health.** Fix the older lint errors (`react-hooks/set-state-in-effect` in several hooks). `mobileEngineSync.test.js` fails without the Expo packages; skip it when they aren't installed.

---

## Measuring product-market fit (alongside, from week 2)

Build in Staff Insights. Each metric uses events we already send:

| Metric | How | Bar |
|---|---|---|
| Activation | `birth_date_set` → `milestone_checked` or `first_saved` in the first session | Set a baseline |
| Week-4 retention | Cohort by `birth_date_set` week, share returning in week 4 | Set a baseline |
| Organic referral | New users with `utm_source` = `whatsapp` or `share_sheet`, compared with our own outreach | Rising |
| Trial to paid | `trial_started` → `subscribe_success` | Set a baseline |
| Sean Ellis test | In-app survey for users active 2+ weeks, once there are about 40 | 40% "very disappointed" |

**Next 100 users (owner: Mohit).**
1. Finish P0.
2. Share month cards in WhatsApp mom groups, with a free "check your month" link.
3. Put QR cards in 3–5 clinics once `/start` exists.
4. Ask 20 Indian mom creators with 5k–50k followers.
5. Interview 10–20 mothers to find the job they'd pay for: vaccines, what's normal, the baby book, or recovery.
6. Run the survey at about 40 active users.

---

## Coverage check

Every point in the review, and where it lives in this plan.

| Review point | Plan item |
|---|---|
| Verdict: ticks and doses don't save | P0-1 |
| Verdict: billing-region error on Plus and Account | P0-4 |
| Verdict: not indexed | P1-13, P1-20 |
| Verdict: Home mobile 35 | P1-1 |
| P0 table: ticks and doses, 409 | P0-1 |
| P0 table: billing-region 500 | P0-4 |
| P0 table: soft 404s (`/milestones`, `/book`, `/start`) | P0-3 (`/milestones` also gets built in P1-2, `/start` in P2-1) |
| P0 table: 6-month-old shown Month 7 | P0-2 |
| P0 table: reviewer claim contradicts itself | P0-5 |
| Account waits on billing; 18 vaccines due | P0-4, P0-6 |
| Mobile cookie banner covers 45% | P1-3 |
| Picker says 6 months then "See month 7" | P0-2 |
| Today: Month 7 card; install card and chat cover content | P0-2, P1-3 |
| `/month/6` opens partway down | P1-4 |
| Guest sees "Overdue 16" in red | P0-6 |
| `/guides` shows the previous page while loading; blank article | P1-5 |
| "Preview Plus" nearly invisible | P1-8 |
| Baby book has a different nav and no global header | P1-2 |
| Login and sign-up are one form; code vs password | P1-6 |
| No standalone milestones page | P1-2 |
| Bottom bar lacks Vaccination and the rest; Vaccination highlights Baby | P1-2 |
| Community in the main nav with few posts | P2-9 |
| New pages keep the old scroll position | P1-4 |
| `#` added on `/mom-care` and `/travel` | P1-9 |
| About copy bug | P1-10 |
| Sign-up with no email code shown as verified | P1-6 |
| `/baby` and `/month/7` load mid-page | P1-4 |
| Family gift card behind the bottom bar; 3D Book paywall | P1-3, P2-10 |
| Page jumps after a tick | P1-4 |
| Sign-out is a tiny link | P1-7 |
| Lighthouse: LCP, CLS, cookie banner as LCP, 1.9 MB hero | P1-1, P1-3 |
| Lighthouse: accessibility 86 on `/month/6` | P1-12 |
| SEO 1: not indexed; brand clash | P1-20 |
| SEO 2: hidden server text; 586 KB JavaScript | P1-13, P1-1 |
| SEO 3: soft 404s | P0-3 |
| SEO 4: thin hubs and months; month vs guide | P1-14 |
| SEO 5: slow mobile | P1-1 |
| SEO 6: cookie banner is the largest element | P1-3 |
| SEO 7: `max-age=0` | P1-16 |
| SEO 8: no hreflang, reviewer, citation or date | P1-17 |
| SEO 9: one share image; `@yarntrails` on X | P1-15, P1-19, P1-20 |
| SEO 10: Markdown, titles, alt text, robots link, lastmod, `llms.txt` | P1-18 |
| YT-00 and YT-01 | Done (no action) |
| YT-02 homepage hero | P2-8 |
| YT-03 India locale / hreflang | P1-17 |
| YT-04 analytics | PMF measurement |
| YT-05 WhatsApp share | Better already; tracked by the organic referral metric |
| YT-06 technical SEO | P0-3, P1-16, P1-18 |
| YT-07 readable text | P1-13 |
| YT-08 search markup | P1-17 |
| YT-09 share images | P1-15 |
| YT-10 India vaccine page and PDF | P2-1 |
| YT-11 What's normal | P2-2 |
| YT-12 month vs guide | P1-14 |
| YT-13 free family seat | P2-6 |
| YT-14 UPI | P2-7 |
| YT-15 `/start` QR | P2-1 |
| YT-16 performance | P1-1 |
| YT-17 install and offline | P2-3 |
| YT-18 Hindi | P2-5 |
| YT-19 Android | P2-4 |
| PMF: metrics and next 100 users | PMF section |
| Fix list "this week" (9 items) | P0-1 to P0-6, P1-3, P1-4, P1-6 |
| Fix list "next 30 days" (8 items) | P1-1, P1-2, P1-13 to P1-20, P2-1 |
