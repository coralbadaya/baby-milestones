# Yarn Trails — Claude / Cursor project guide

Baby milestone tracker and mom care (React + Vite). Use this file for **fast agent orientation**; deeper context lives in linked docs.

---

## Read first

| Doc | When |
|-----|------|
| [`docs/doctrine-summary.md`](docs/doctrine-summary.md) | Principles, non‑negotiables (1 page) |
| [`docs/seo-page-one.md`](docs/seo-page-one.md) | **Page-one ambition** — one canonical URL per head term, GSC, what we will not spam |
| [`memory.md`](memory.md) | File map, localStorage keys, assistant KB, routes |
| [`.cursor/rules/coral.mdc`](.cursor/rules/coral.mdc) | UI workflow + full design doc index |

---

## Stack

- **Frontend:** React 19, Vite 8, Vitest, React Router 7
- **Phone:** Expo in `mobile/` — iOS and Android. Plan: `docs/mobile-app-plan.md`. Needs Node 22 or newer.
- **Backend:** Supabase (auth, Postgres, storage)
- **Hosting:** Vercel (GitHub `main` → production). Team **nestmile**, project **baby-milestones**, domain yarntrails.com.
- **Brand:** Yarn Trails — `src/constants/brand.js`

**Deploy:** commit + `git push origin main`. Do not `vercel deploy --prod` unless explicitly asked. Never enable `cleanUrls` in `vercel.json` (it 404s `/admin`, `/login`, `/account`).

---

## Commands

```bash
npm run dev              # local dev (Vite also serves POST /api/analytics)
npm test                 # unit tests (excludes integration)
npm run test:it          # Supabase integration (migration + seed required)
npm run verify:data      # milestone + mom-milestone integrity
npm run build            # production build
npm run seed:test-users  # test admin/user accounts
```

Before merge: `npm test` · `npm run verify:data` (if data changed) · `npm run build`

---

## Routes (summary)

Primary nav (desktop): Today · Album · Community · My Baby · My Care · Guides. Essentials, Shopping, Travel and Vaccination sit in My Baby's menu.
Phone tab bar: Today · Album · Community · Baby · More (`MOBILE_TABS`, `MORE_MENU`, `mobileTabFromPath` in `src/routes.js`; `src/components/MobileTabBar.jsx`). Essentials, Shopping, Travel and Vaccination light Baby; My Care and Guides are in More. All 36 months: `/milestones`.

Source of truth: `src/routes.js` · Spec: `docs/information-architecture.md`

Auth: `/login` and `/signup` share one email form · `/verify-email` (optional) · `/forgot-password` → `/reset-password` · `/account`  
Admin: `/admin` · `/admin/insights` · `/admin/inbox` · `/admin/users` · `/admin/promos` · `/admin/diy` · `/admin/newsletter` · `/admin/community` · `/admin/guides`  
Community permalinks: `/community/feed/:slug` (a post's own page, `src/pages/CommunityPost.jsx`: post, comments with one level of replies, more posts) · `/community/recipes/:id` · `/community/tips/:id`. Today shows three feed posts (`home/TodayCommunity.jsx`, picked by `pickTodayPosts`); Comment and Reply anywhere open the post page at `#comments`. Reply emails: after a comment saves, `useMemories.addComment` calls the Supabase function `community-comment-notify`, which mails the person replied to and the post's writer through Resend (text in `supabase/functions/_shared/commentEmail.js`; choice in `community_email_prefs`, switch on Account → More, one-click off at `/newsletter/unsubscribe?type=replies&token=`; every mail logged in `community_comment_emails`, at most one per person per post per 30 minutes).  
Company: `/contact` · `/feedback`

---

## localStorage (client state)

| Key | Purpose |
|-----|---------|
| `babyBirthDate` | DOB of the child being worked on |
| `yarntrailsActiveChildId` | Child picked in the switcher (`baby_profiles.id`) |
| `babyMilestoneChecks` | Milestone checkboxes |
| `yarntrailsFirstMoments` | Life firsts media |
| `yarntrailsPremium` | Anonymous premium preview |
| `yarntrailsJourney` | Album journey from Today: status and stop (`src/journey/`) |

Full list: [`memory.md`](memory.md#localstorage-keys)

---

## Feature map

### Today & My Baby

| File | Role |
|------|------|
| `src/pages/Home.jsx` | Today dashboard |
| `src/components/WelcomeHero.jsx`, `TodayHero.jsx` | Today hero — first visit / returning |
| `src/components/HomeJobs.jsx`, `TodayFocus.jsx`, `BookPortal.jsx` | Jobs grid, this week's cards, baby book card |
| `src/components/BirthDatePicker.jsx` | Birth-date picker sheet on Today (`src/utils/birthDate.js`, `bdp-` styles) |
| `src/components/children/*`, `src/hooks/useBabyIdentity.jsx` | Many children per account: switcher (header + baby book), add / edit sheet, Account → Children. Every tracker takes `babyProfileId` = the picked child (`kid-` styles, `src/utils/children.js`) |
| `src/styles/today.css` | Today page styles (`td-` classes) |
| `src/pages/Baby.jsx` | My Baby hub + life firsts journal |
| `src/pages/MonthDetail.jsx` | Month detail |
| `src/components/Timeline.jsx` | Carousel (Home) / grid (Baby) |
| `src/data/milestones.js` | 36-month milestone data |
| `src/data/firsts.js` | 17 life-first moments |
| `src/hooks/useFirstMoments.js` | Life firsts storage |

### My Care

| File | Role |
|------|------|
| `src/pages/MomCare.jsx` | Page wrapper |
| `src/components/MomCareTips.jsx` | Timeline + 16 topic tabs |
| `src/components/MomMilestonesPanel.jsx` | Postpartum timeline |
| `src/data/momMilestones.js` | Mom milestone periods |
| `src/data/momCareTips.js` | Self-care content |

### Essentials & health

| File | Role |
|------|------|
| `src/pages/Essentials.jsx` | Shopping + travel hub |
| `src/pages/Shopping.jsx` | Checklist |
| `src/pages/Travel.jsx` | Travel tips |
| `src/pages/Vaccination.jsx` | Vaccine tracker |
| `src/data/travelTips.js` | Travel tips by type |

### Parenting Assistant

| File | Role |
|------|------|
| `src/utils/assistantMatch.js` | Keyword routing + month context |
| `src/data/assistantResponses.js` | Static guides (30+ topics) |
| `src/data/growthData.js` | WHO weight/height, sleep by month |
| `src/components/AssistantPanel.jsx` | UI on Home + Month Detail |

**Extend KB:** update `memory.md`, `assistantResponses.js`, `assistantMatch.js`, `assistantMatch.test.js` — see [`.cursor/rules/claude.mdc`](.cursor/rules/claude.mdc)

### Staff Insights

| File | Role |
|------|------|
| `src/pages/admin/AdminInsights.jsx` | Staff dashboard (`/admin/insights`) |
| `api/analytics.js` | Consented event ingest (`POST /api/analytics`) |
| `api/analytics-rollup.js` | Daily rollup + IP scrub cron |
| `scripts/vite-dev-api.mjs` | Local Vite middleware so `/api/analytics` works in `npm run dev` |
| `docs/product-analytics.md` | Event list, retention, env vars |

Parents never see Insights. Ingest skips `/admin`. Server secrets: `SUPABASE_SERVICE_ROLE_KEY`, `ANALYTICS_IP_SALT`, `CRON_SECRET` (never `VITE_`).

### Auth & membership

| File | Role |
|------|------|
| `src/context/AuthContext.jsx` | Session, profile, membership, OTP, promo redeem |
| `src/pages/Login.jsx`, `SignUp.jsx`, `VerifyEmail.jsx` | Auth flow |
| `src/components/auth/*` | `RequireAuth`, `RequireRole`, `OtpVerifyForm` |
| `src/components/PremiumGate.jsx` | Premium content gating |
| `docs/auth-membership-admin.md` | Supabase setup, admin roles, test users |

### Shared UI

| File | Role |
|------|------|
| `src/components/PageHero.jsx` | Editorial heroes |
| `src/components/Select.jsx` | All dropdowns |
| `src/components/Footer.jsx` | Global footer |
| `src/components/CoralLogo.jsx` | Yarn Trails mark + lockup |
| `src/components/Icon.jsx` | Phosphor icons (duotone default) |

---

## Conventions

- UI label **Watch For** (not "Take Care") for warning cards
- Assistant: educational only; emergencies → pediatrician / local emergency number
- Mom milestones: educational only; postpartum emergencies → obstetrician / local emergency number
- Contact form: `submit_contact_form` RPC (not direct table insert). `/feedback` uses the same RPC with topic subjects.
- UI changes: read design docs first, update docs after — see `.cursor/rules/coral.mdc`
- **Phone first.** Design and check every parent feature at 390px before desktop: 56px targets, calm space, heroes that grow with their copy, primary job one tap from Today. Desktop widens the same layout. Elite means room, not a dense grid. Admin is a staff console.
- Data changes: `npm run verify:data` + `npm test`
- **Search:** Yarn Trails aims to be the best early-motherhood product in this market and the best honest Google/AI answer for every job we claim. One head term → one URL (never 14k thin pages). Pattern: [`docs/seo-page-one.md`](docs/seo-page-one.md). YMYL: we do not pretend to replace CDC/AAP. After new guides: `npm run audit:seo`, then request indexing in Search Console.

---

## When to update `memory.md`

Update in the same session when you change:

- Primary routes or nav labels
- localStorage keys
- Assistant topics or match priority
- Major file locations or feature ownership
- Admin routes or roles

---

*Yarn Trails · See [`memory.md`](memory.md) for full living reference*
