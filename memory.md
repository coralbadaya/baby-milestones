# Yarn Trails — Project Memory

> Living reference for humans and AI agents. **Principles:** [`docs/doctrine-summary.md`](docs/doctrine-summary.md) · **Full constitution:** [`docs/doctrine.md`](docs/doctrine.md)

Last updated: December 2026

---

## Product snapshot

| | |
|---|---|
| **Name** | Yarn Trails — *The art of early motherhood* |
| **Audience** | Affluent new mothers, tier‑1 cities; babies 0–36 months |
| **Positioning** | Quiet-luxury editorial + **AI baby book**. Plus features are open as a promo (`PLUS_PROMO_OPEN` in `src/constants/premium.js`). Paid Plus checkout stays. **Ambition:** best product in early motherhood and best honest search answer per job — [`docs/seo-page-one.md`](docs/seo-page-one.md) |
| **Stack** | React 19 · Vite 8 · Vitest · Supabase · Vercel |

### Journey nav (primary)

Today · Album · Community · My Baby · My Care · Guides (desktop top bar; Essentials, Shopping, Travel and Vaccination are in My Baby's menu; Baby book links to `/baby/book`; sections with more than one page open their named pages). **Mobile top bar:** logo + Plus + account menu (`HeaderMobileActions.jsx`, `MOBILE_USER_MENU` in `routes.js`). **Every page, visitors too, phone and desktop:** the site menu beside the logo (`SiteSwitcher.jsx`, `constants/sites.js`), and WhatsApp and Cart in the header (`HeaderQuickActions.jsx`); WhatsApp opens a sheet with ready-made, editable messages, the first one picked by page (`utils/whatsappMessage.js`); Cart shows the shared cart's count (`utils/sharedCart.js`, `/api/cart` rewritten to the studio's Worker) and opens it on the gift shop. The same header frame is on book. and gifts.yarntrails.com (docs/design-system-2026.md, "One header across the three Yarn Trails sites"). On a phone the baby switcher then shows only the baby's picture. **Mobile bottom bar (5):** Today · Baby · Essentials · Baby book · More. Vaccination is a card on Essentials, not its own tab.

Footer-only: Progress · Sources · Premium (also header CTA)

### Mental model

```
Today (what matters now)
  └── My Baby (milestones, life firsts)
  └── My Care (postpartum timeline + self-care)
  └── Essentials (shopping, travel, vaccination)
  └── Community (feed, recipes, tips)
```

Routes source of truth: `src/routes.js` · IA spec: `docs/information-architecture.md`

---

## Conventions (always apply)

| Rule | Detail |
|------|--------|
| Warning cards | Label **Watch For** — never "Take Care" |
| Baby health | Educational only; emergencies → pediatrician / local emergency number |
| Mom / postpartum | Educational only; emergencies → obstetrician / local emergency number |
| Assistant | Every response includes `MEDICAL_DISCLAIMER`; never diagnose |
| Premium | Invitation tone; **Basic** = free tracking; **Plus** = stories, flip-book, editorial. While `PLUS_PROMO_OPEN` is on, those Plus features work on every account and the UI says it is a promo. Paid membership (`isPremium`) stays separate. |
| UI dropdowns | Use `src/components/Select.jsx` — no raw `<select>` |
| Brand copy | `src/constants/brand.js` — user-facing name is **Yarn Trails** |
| Legacy CSS names | Repo/CSS may still say `coral` — do not rename casually |

---

## localStorage keys

| Key | Purpose |
|-----|---------|
| `babyBirthDate` | DOB of the child being worked on (ISO date string) — cache; signed-in source is `baby_profiles` |
| `babyName` | Name of the child being worked on — cache; signed-in source is `baby_profiles` |
| `yarntrailsVisits` | Visit count (one per browser session); the install card waits for a second visit (`InstallPrompt.jsx`) |
| `yarntrailsPendingWrites` | Ticks, shopping checks and vaccine doses not yet confirmed by the database, per child (`src/utils/cloudSave.js`). Laid over cloud data on load and re-sent |
| `yarntrailsActiveChildId` | `baby_profiles.id` of the child picked in the switcher on this browser (`src/utils/children.js`) |
| `babyMilestoneChecks` | `{ [milestoneId]: boolean }` — cache; signed-in source is `milestone_checks` (shop-* ids migrated out) |
| `yarntrailsShoppingChecks` | Shopping checklist checks — cache; signed-in source is `shopping_checks` |
| `yarntrailsShoppingSplit` | One-time flag after splitting shop-* ids from `babyMilestoneChecks` |
| `yarntrailsCloudMerged` | `{ userId, at, domains }` — which sync domains have merged for this user |
| `babyVaccineScheduleType` | `india` \| `cdc` \| custom default — cache; signed-in `vaccine_settings` |
| `babyVaccineRecords` | Vaccination completion records — cache; signed-in `vaccine_records` |
| `babyCustomVaccines` | User-added vaccines — cache; signed-in `custom_vaccines` |
| `babyVaccineReminderDays` | Reminder offset (default 7) — cache |
| `yarntrailsFirstMoments` | Life firsts media + notes (`useFirstMoments`) — cache; signed-in Storage + `first_moments` |
| `yarntrailsStoryDrafts` | Baby book month stories edited while signed out, per child (`src/utils/storyDrafts.js`). Saved to `baby_stories` on sign-in, then removed |
| `yarntrailsPremium` | Anonymous premium preview (`PREMIUM_STORAGE_KEY`) |
| `yarntrailsJourney` | The Album journey from Today: `{ status: 'on' \| 'done' \| 'left', stop }` (`src/journey/journeyStore.js`) |
| `yarntrailsJourneyMute` | `'1'` when the journey's music is turned off |
| `yarntrailsAlbumPhotos` | Monthly album photos (`useMonthlyAlbum`) — anonymous only |
| `yarntrailsStoryChoices` | Story language, scene, narrator, art style, and folk tale, per child (`src/utils/storyChoices.js`) |
| `yarntrailsStoryVoice` | The voice that reads stories aloud: a storyteller or the parent's own (`src/utils/storyVoicePref.js`) |
| `yarntrailsVoiceNotes` | Voice notes (`useVoiceNotes`) — anonymous only |
| `yarntrails-cookie-consent` | Cookie consent preference (local only) |
| `yarntrails-install-prompt-dismissed` | PWA install prompt dismiss (local only) |
| `coral_memories` | Community memories (local overlay; signed-in uses published cloud rows) |
| `coral_saved_recipes` | Saved recipe IDs — cache; signed-in `user_saved_recipes` |
| `coral_helpful_tips` | Helpful community tips — cache; signed-in `user_helpful_tips` |
| `shopRangeFrom` / `shopRangeTo` | Shopping checklist month range (local only) |

Sign-out removes the account's copies listed in `src/utils/signOutCleanup.js` (`ACCOUNT_CACHE_KEYS`: child identity, ticks, vaccines, firsts, story choices, community caches) and reloads on Today; `sessionStorage.yarntrailsSignedOut` makes the next load clear them again.

Signed-in users: Supabase `memberships` is source of truth for premium (not localStorage). Tracking, vaccines, firsts, and baby identity sync to Postgres after one merge per domain (`yarntrailsCloudMerged`).

---

## Feature file map

### Core app

| Area | Key files |
|------|-----------|
| Shell | `src/App.jsx`, `src/components/Header.jsx`, `src/components/HeaderMobileActions.jsx`, `src/components/HeaderQuickActions.jsx`, `src/components/SiteSwitcher.jsx`, `src/constants/sites.js`, `src/utils/sharedCart.js`, `src/components/AccountMenu.jsx` (account menu with Sign out, phone and desktop), `src/utils/whatsappMessage.js`, `src/components/ScrollManager.jsx` (a link with `state: { keepScroll: true }` keeps the scroll: Community tabs, an open recipe or tip), `src/components/Footer.jsx` |
| Routes | `src/routes.js` (admin guides/tags: `ROUTES.adminGuides`, `/admin/guides`) |
| Brand / SEO | `src/constants/brand.js`, `src/data/homepageCopy.js`, `src/seo/` (incl. `keywordSeeds.js`), `src/data/guideSeoEnrichment.js`, `GuideQuickLinks` / `GuideFaqSection`, `src/utils/pageMeta.js`, `src/components/StructuredData.jsx`, `docs/seo-keywords.md`, `docs/seo-keywords-matrix.md` (`npm run generate:seo-keywords`), `.cursor/skills/seo-keywords/SKILL.md`, growth baseline in `docs/growth/` |
| Styles | `src/styles/global.css`, `src/styles/editorial-system.css` |

### Today & My Baby

| Area | Key files |
|------|-----------|
| Home | `src/pages/Home.jsx`, `src/components/WelcomeHero.jsx`, `TodayHero.jsx`, `BabyNameField.jsx`, `HomeJobs.jsx`, `TodayFocus.jsx`, `BookPortal.jsx`; the moving parts in `src/components/home/` (`HeroScenes` banner pictures, `MonthDial` 36-month slider, `OpeningBook`, `TrailBand` photo band, `TrailEnd`, `YarnTrail` the thread, `YarnUnderline`, `Reveal`); scroll motion in `src/utils/scrollScenes.js` with `src/hooks/useScrollScene.js`, `useTilt.js`, `useCountUp.js`; `src/styles/today.css` (layout) and `src/styles/today-motion.css` (soft clay, motion); the banner photo in the first HTML is `.seo-hero` in `index.html`; `docs/home-redesign.md` |
| Yarn and the Album journey | `src/components/yarn/` (`YarnStrand`, `YarnBall`, `yarnGeometry.js`), `src/styles/yarn.css`, `src/utils/yarnPath.js` (`twistPath`), the ball photographs `public/images/yarn/ball-<tone>.webp` made by `scripts/yarn-ball/`; the journey: `src/journey/` (`stops.js`, `keys.js`, `journeyStore.js`, `JourneyContext.jsx` provider in `App.jsx`, `useJourney.js`), `src/components/journey/` (`JourneyLayer`, `JourneyThread`), `src/components/home/JourneyOffer.jsx`, `src/styles/journey.css`, `src/utils/journeyMusic.js`, `public/sounds/journey-lullaby.mp3`; `docs/home-redesign.md` §13 |
| Soft clay (every page) | `src/styles/clay.css` (tokens, backdrop, card lists, page hero, reading sheets, footer), `src/components/ClayBackdrop.jsx` (mounted in `App.jsx`), `src/components/PageHero.jsx`; `docs/design-system-2026.md` → "Soft clay, across the site" |
| Baby hub | `src/pages/Baby.jsx` |
| Month detail | `src/pages/MonthDetail.jsx`, `src/data/milestones.js` |
| All milestones (`/milestones`) | `src/pages/Milestones.jsx`: year switch (`?year=1–3`, opens on the baby's year), one year of month cards at a time, no progress bars |
| Timeline | `src/components/Timeline.jsx` (carousel on Home, grid on Baby) |
| Children | `src/hooks/useBabyIdentity.jsx` (children, active child, add / edit / remove), `src/utils/children.js`, `src/components/children/` (`ChildSwitcher` in header + book top bar, `ChildSheet` add / edit, `ChildrenPanel` on Account), `src/styles/children.css` (`kid-` classes), migration `20261130120000_baby_profiles_many_children.sql` |
| Life firsts | `src/data/firsts.js`, `src/hooks/useFirstMoments.js`, `src/components/firsts/*`, `docs/first-moments-ui-design.md` |
| DIY | `src/data/diyActivities.js`, `src/data/diyImages.js`, `docs/diy-images-admin.md` |

### My Care

| Area | Key files |
|------|-----------|
| Page | `src/pages/MomCare.jsx`, `src/components/MomCareTips.jsx` |
| Postpartum timeline | `src/components/MomMilestonesPanel.jsx`, `src/data/momMilestones.js`, `src/utils/momMilestones.js` |
| Self-care topics | `src/data/momCareTips.js` — Timeline + 16 topic tabs |

Mom Care topic IDs: `timeline`, `mentalHealth`, `pelvicFloor`, `cSection`, `sleep`, `hairLoss`, `posture`, `nippleCare`, `supplements`, `boneDensity`, `stretchMarks`, `hydration`, `nutrition`, `exercise`, `recovery`, `massage`, `walking`

### Essentials & health

| Area | Key files |
|------|-----------|
| Hub | `src/pages/Essentials.jsx` |
| Shopping | `src/pages/Shopping.jsx`, `src/components/ShoppingChecklist.jsx` |
| Travel | `src/pages/Travel.jsx`, `src/data/travelTips.js` |
| Vaccination | `src/pages/Vaccination.jsx` |

Travel types: `car`, `air`, `train`, `dayOuting`, `hotel` — parsed in `assistantMatch.js` and Travel page tabs.

### Community & content

| Area | Key files |
|------|-----------|
| Community | `src/pages/Community.jsx` — tabs: `feed`, `recipes`, `tips`, `create` |
| Guides | `src/pages/Guides.jsx`, `src/pages/GuideArticle.jsx`, `src/data/guides.js` |
| Static / legal | `src/pages/StaticPage.jsx`, `src/data/legalContent.js` |
| FAQ | `src/pages/Faq.jsx` |
| Contact | `src/pages/Contact.jsx` — `submit_contact_form` RPC (press, partnership, general) |
| Feedback | `src/pages/Feedback.jsx` — topic cards + optional note; same RPC, lands in Inbox |

### Auth, membership, admin

| Area | Key files |
|------|-----------|
| Auth | `src/context/AuthContext.jsx`, `src/pages/Login.jsx`, `SignUp.jsx`, `VerifyEmail.jsx`, `PasswordReset.jsx` (/forgot-password, /reset-password), `Account.jsx` |
| Guards | `src/components/auth/RequireAuth.jsx`, `RequireRole.jsx`, `OtpVerifyForm.jsx` |
| Pricing / Plus (`/pricing`, old `/premium` redirects) | `src/pages/Pricing.jsx` (questions: `PRICING_FAQS`), `PremiumGate`, `src/constants/premium.js`, `src/utils/entitlements.js` |
| AI baby book | `src/components/book/*`, `src/book/albumHtml.js` (3D album document, used by the Book tab and the download), `src/book/engine` (shared sheet, reel, and phone poses, 1.9s), `src/book/pageFold.js` (legacy names plus the offline script), `src/book/pageLayouts.js` (open-book spreads), `src/book/albumStore.js` (per-account local store), `scripts/personal-album.mjs` (private photos, page editor file), **dev QA** `src/pages/dev/PageTurnPlayground.jsx` at `/dev/page-turn-playground` (Vite dev only — see `docs/page-turn-qa.md`). A month: `/baby/book/stories?month=1..12` (`ROUTES.babyBookStories`, `src/utils/bookStoryMonth.js`): a month strip, the photos as a cover carousel, then the story card; style, photo viewer, story reader, voice and sign-in open in sheets (`src/components/Sheet.jsx`, `BookSheet.jsx`; Back closes them, `src/hooks/useBackToClose.js`). **Home is the book's menu** (inner screens link back): the drawn book opens the Flipbook and the next step opens a month; below them three tabs (`BookTabs.jsx`, kept in `?view=months|more|print` with replace, so Back still leaves in one step; a sideways swipe moves between them on a phone). **Months**: three step cards (`home/BookSteps.jsx`: add photos → make each story yours → print with Lullabook) and twelve numbered tiles. **More pages**: Special pages (`/baby/book/ideas`) and Family. **Print**: `home/LullabookPanel.jsx` sends the year to Lullabook (`VITE_LULLABOOK_URL`, default https://book.yarntrails.com, a separate Vercel project in the nestmile team) through a one-time code: `src/utils/lullabookHandoff.js` builds the snapshot (own photos as 24-hour signed links, stories; never sample photos) and `create_lullabook_handoff` stores it in `lullabook.handoffs`; Lullabook redeems it once within 30 minutes (`redeem_lullabook_handoff`, migration `20261210130000_lullabook_handoff.sql`). Every month has a story: saved, else edited in this browser (`src/utils/storyDrafts.js`), else the month's starter (`src/data/defaultMonthStories.js`, not labelled); `story/StoryEditSheet.jsx` changes it in two tabs (Your words · Write with AI, the second holding the notes, photos and style: Dream · Language · Tone · Folk tale). Reading aloud is one player (`src/utils/storyAudio.js`, `src/hooks/useStoryPlayer.js`): a server voice per page when signed in, kept in the browser, else the phone's own voice; `story/StoryVoiceSheet.jsx` picks the voice and records the parent's; `story/StoryShareSheet.jsx` exports a picture, a print/PDF page, an MP3 and the words (`src/utils/storyExport.js`). A month's own story is printed on its page in the Flipbook (`chapterAlbum.js`). Styles for these: `src/styles/baby-book-flow.css`. `src/utils/bookSamples.js` decides each month's picture: the parent's own, else a tagged sample for a month the baby has reached (`public/images/journey/book/`, built by `scripts/build-journey-thumbs.mjs`). Photos can be removed, and one per month chosen as cover (`album_photos.is_cover`, optional). Special pages are cards with a drawn preview of the page (`idea-studio/IdeaPreview.jsx`, `src/utils/ideaPreview.js`), on shelves a phone swipes; a card opens `IdeaCreationFlow.jsx` in a sheet. The Flipbook gives the book the stage: one row of controls (Cover, previous, Play, next, Options) and the rest in an Options panel (`body.embedded` in `src/book/albumHtml.js`; the downloaded copy keeps every control). Family: the circle and voice messages, the sealed letter as an envelope (`FamilyLetter.jsx`, `src/hooks/useFamilyLetter.js`, `src/utils/familyLetter.js`; the same sheet opens from the letter special page), and two drawn print options. `src/styles/baby-book.css` loads with the book only. `/baby/book` is noindex but not blocked in robots.txt, so the noindex can be read (`src/seo/routes.js`). `src/utils/bookProgress.js` works out what each month holds and the next step; `src/utils/chapterAlbum.js` puts each photo on its month in the flipbook; `baby_stories.story_month` records a story's month. |
| iOS / Android | `mobile/` (Expo), plan in `docs/mobile-app-plan.md`. Birth date key `babyBirthDate` matches the website |
| GA4 / GTM | `GTM-MNS7GQ24`, `G-7E22FF9EJN` — consent-gated; see `docs/ga4-gtm.md` |
| Billing (dual) | **IN** → Razorpay (`api/razorpay-checkout.js`, `api/razorpay-webhook.js`, `src/utils/razorpayCheckout.js`). **ROW** → Stripe USD (`api/checkout.js`, `api/stripe-webhook.js`, `src/utils/stripeCheckout.js`). Region: `api/billing-region.js`, `src/hooks/useBillingRegion.js`, `profiles.billing_country` override. USD = INR ÷ 100 in `src/constants/premium.js`. |
| Admin | `src/pages/admin/*`, `docs/auth-membership-admin.md`, `docs/admin-portal-design.md`, `docs/product-analytics.md` |

Admin routes: `/admin`, `/admin/insights`, `/admin/inbox`, `/admin/users`, `/admin/users/:userId`, `/admin/promos`, `/admin/billing`, `/admin/diy`, `/admin/newsletter`, `/admin/community`, `/admin/community/posts/:id`

Public community permalinks: `/community/feed/:slug` (`pages/CommunityPost.jsx`; teasers `components/community/CommunityPostTeaser.jsx`; Today section `components/home/TodayCommunity.jsx`; styles `styles/community-post.css`; replies use `community_memory_comments.parent_id`, one level, `threadComments()` in `utils/community.js`), `/community/recipes/:id`, `/community/tips/:id`

Roles: `user` · `support` (inbox) · `admin` (full)

### Shared UI

| Component | Path |
|-----------|------|
| PageHero | `src/components/PageHero.jsx` |
| Select | `src/components/Select.jsx` |
| Icon (Phosphor) | `src/components/Icon.jsx`, `src/utils/phosphorIconMap.js` |
| Logo | `src/components/CoralLogo.jsx` (legacy component name) |
| Assistant | `src/components/AssistantPanel.jsx` |

---

## Parenting Assistant — knowledge base

Implementation: `src/utils/assistantMatch.js` · `src/data/assistantResponses.js` · `src/data/growthData.js`

Shown on: **Today** (`/`) and **Month detail** (`/month/:n`)

### Month resolution (order)

1. Parsed in query: `month 4`, `4 month`, `4mo`
2. Else `selectedMonth` (month detail page)
3. Else `currentMonth` from `babyBirthDate`
4. Clamp 1–36

### Gender in query

- `girl`, `baby girl`, `daughter` → girls WHO ranges
- `boy`, `baby boy`, `son` → boys WHO ranges

### Match priority (high → low)

1. choking / obstruction
2. fever
3. feeding (not spit-up)
4. head circumference
5. weight / height / growth chart
6. sleep regression
7. sleep schedule / night waking
8. safe sleep
9. solids
10. reflux / spit up
11. teething, colic, constipation, skin, vaccines, jaundice, eyes, cold/cough
12. crawling, walking, sitting
13. hearing, language
14. tummy time, growth spurt
15. bath, travel, baby proofing, hiccups, pacifier, separation, bonding, play
16. development check
17. crying / fussy
18. month-aware fallback

### Topics (30+)

#### Growth

| Topic | Keywords |
|-------|----------|
| weightHeight | weight, ideal weight, kg, pounds, percentile, growth chart, height, length |
| headCircumference | head size, fontanelle, soft spot |

Data: `growthData.js` (WHO 15th–85th approx.)

#### Sleep

| Topic | Keywords |
|-------|----------|
| sleepRegression | sleep regression, 4 month sleep |
| sleepSchedule | how much sleep, nap schedule, awake window, overtired |
| nightWaking | night feed, sleeping through, waking at night |
| safeSleep | safe sleep, sids, cosleep, crib |

#### Feeding & digestion

| Topic | Keywords |
|-------|----------|
| feedingIssues | feed, bottle, breast, latch, refuse |
| solids | solids, weaning, puree |
| refluxSpitUp | spit up, reflux, projectile |

#### Illness

| Topic | Keywords |
|-------|----------|
| fever | fever, temperature, thermometer |
| coldCough | cold, cough, congestion |
| jaundice | jaundice, yellow skin |
| eyeCare | sticky eye, tear duct, vision |

#### Motor & language

| Topic | Keywords |
|-------|----------|
| crawling, walking, sittingUp, language, hearing, tummyTime, developmentCheck |

#### Everyday

| Topic | Keywords |
|-------|----------|
| teething, colic, constipation, skinCare, immunizations |
| hiccups, pacifier, babyProofing, playToys |
| separationAnxiety, bonding, bathTime, travel |
| choking, growthSpurt, monthCrying (fallback) |

### Assistant test queries

| Query | Expected |
|-------|----------|
| ideal weight for a 4 month old baby girl | weightHeight, month 4 |
| how much should my 6 month old weigh | weightHeight |
| how many hours should my baby sleep | sleepSchedule |
| when will my baby crawl | crawling |
| baby has fever | fever |
| 3 month old spitting up | refluxSpitUp |
| when will baby say mama | language |
| baby not responding to sounds | hearing |
| is it ok to use pacifier | pacifier |
| flying with my 4 month old baby | travel (air), month 4 |
| road trip with 9 month old | travel (car), month 9 |

### Extending the assistant

When adding a topic:

1. Add content in `src/data/assistantResponses.js`
2. Wire matching in `src/utils/assistantMatch.js`
3. Add tests in `src/utils/assistantMatch.test.js`
4. Update **this file** (topic table + priority if needed)
5. Run `npm test`

Rules (from `.cursor/rules/claude.mdc`):

- Max ~6 paragraphs in body
- Reference AAP/WHO/CDC-style guidance; never diagnose
- Append `MEDICAL_DISCLAIMER` via `withDisclaimer()`

---

## Life firsts (17 moments)

Carousel on **Today**; full journal on **My Baby** (`/baby#moments`).

IDs: `birth`, `homecoming`, `first-smile`, `first-laugh`, `crawling`, `clapping`, `sitting-up`, `standing`, `first-tooth`, `bath-time`, `first-birthday`, `first-words`, `rolling-over`, `waving-bye`, `first-walk`, `first-food`, `first-haircut`

Storage: `yarntrailsFirstMoments` (localStorage data URLs, 2 MB limit). Supabase sync planned.

---

## Commands

```bash
npm run dev              # local dev (http://localhost:5173)
npm test                 # unit tests
npm run test:it          # Supabase integration (needs migration + seed)
npm run verify:data      # milestone + mom-milestone integrity
npm run build            # production build
npm run seed:test-users  # test admin/user accounts
npm run generate:brand   # favicon, PWA icons from logo SVG
npm run generate:sitemap # public/sitemap.xml + robots.txt
npm run audit:seo        # inventory / canonical / private-URL checks
npm run build            # sitemap + vite + SEO prerender
```

Quality gate before merge: `npm test` · `npm run verify:data` (if data changed) · `npm run build`

---

## Doc index (quick)

| Need | Doc |
|------|-----|
| Principles (1 page) | `docs/doctrine-summary.md` |
| Constitution | `docs/doctrine.md` |
| Design system | `docs/design-system-2026.md` |
| Nav / IA | `docs/information-architecture.md` |
| Dev workflow + creds | `docs/development-workflow.md` |
| Auth / admin | `docs/auth-membership-admin.md` |
| Agent UI rules | `.cursor/rules/coral.mdc` |
| Assistant rules | `.cursor/rules/claude.mdc` |
| Full doc map | `.cursor/rules/coral.mdc` design doc table |

---

## Changelog (memory)

| Date | Change |
|------|--------|
| Nov 2026 | Many children per account (up to 12), each with a relation (own child, grandchild, niece/nephew, friend's baby, someone else — gifts) and a colour. Switcher in the header and baby book; every tracker and the baby book follow the picked child. Adding a second child needs sign-in. |
| Sep 2026 | `/feedback` product feedback page (topic cards → admin Inbox) |
| Sep 2026 | Technical SEO: SPA rewrite, canonical helpers, dynamic sitemap/robots, prerender of all public URLs |
| Jul 2026 | Expanded memory: project snapshot, file map, localStorage, life firsts, updated nav/IA |
| Earlier | Parenting assistant KB only (topics, priority, test queries) |

When you change routing, storage keys, assistant topics, or major file locations — **update this file in the same session**.
