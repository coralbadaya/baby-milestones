# Information Architecture

> Journey-ordered navigation for affluent new mothers. **Sequence over surface.** The phone is the product: Today is the front door, and every parent job is one tap from Today or the bottom bar.

---

## Top bar (desktop) and bottom bar (phone)

Seven journey links in one 56px row, plus account and Plus. A section that holds more than one page opens a square menu, and each row uses that page's name. Desktop order: Today · Album · Community · My Baby · My Care · Guides; My Baby's menu holds All milestones, Vaccination, Essentials, Shopping and Travel. On a phone the five jobs are Today · Album · Community · Baby · More.

| Label | Route | Section key | Purpose |
|-------|-------|-------------|---------|
| **Today** | `/` | `today` | Personalized dashboard — focus cards, collapsed timeline |
| **My Baby** | `/baby` | `baby` | Full milestone timeline and life firsts |
| **Baby book** | `/baby/book` | `book` | Baby book. Home is its menu: the book itself (it opens the Flipbook), one next step, the year as twelve numbered tiles, and rows for Special pages and Family. A month is a page of the book: its photos as the cover, then its story; choices and viewers open in sheets. Special pages are cards that show the page each one makes. The Flipbook is one screen: the book, a row of five controls, and Options. Family holds the voice messages, the sealed letter and the print options. Inner screens carry a link back; there is no tab strip. Each screen has its own page title, and Back closes a sheet before it leaves a screen. The open promo is explained on Plus. |
| **My Care** | `/mom-care` | `momCare` | Postpartum timeline + self-care topics |
| **Essentials** | `/essentials` | `essentials` | Shopping, travel, and the vaccination tracker |
| **Community** | `/community/feed` | `community` | Feed, recipes, tips |
| **Guides** | `/guides` | `guides` | Editorial articles in the original library sections (Early Years, Memories, Baby Development, Mom Care, Health & Safety, Compare). Job tags (Milestones, Vaccines, Food, Play, Care, Mom, Memories, Compare) filter those sections; a guide can carry several tags. Month-by-month clones sit under Milestones, not on All. Staff edit tags at `/admin/guides`. `?tag=` is shareable. |

**Named pages inside a section** (desktop menu, same words as the page):

| Section | Pages |
|---------|--------|
| Today | Today, Progress |
| Essentials | Essentials, Shopping, Travel, Vaccination |
| Community | Mom Feed, Baby Recipes, Parenting Tips |

**Bar end (desktop):** Sign in / Account + **Plus** square button — not in `PRIMARY_NAV` data.

**Mobile bottom bar (5 items):** Today · Album · Community · Baby · More. Essentials, Shopping, Travel and Vaccination light Baby; My Care, Essentials, Vaccination, Guides and FAQ are in More.

### Demoted to footer

| Label | Route | Reason |
|-------|-------|--------|
| Progress | `/progress` | Secondary analytics; profile-adjacent |
| Sources | `/sources` | Trust footnote, not primary journey |
| Pricing | `/pricing` (`/premium` redirects, 301) | Also header "Plus" CTA + gates; footer link "Pricing" |

### Deep links

- `/month/:n` — month detail (nav highlights **My Baby**)
- `/baby#moments` — life firsts journal (deep link from Today)
- `/shopping`, `/vaccination`, `/travel` — reachable from hubs
- `/community/:tab` — community sub-tabs (`feed`, `recipes`, `tips`, `create`)
- `/community/feed/:slug` — memory permalink (highlights that post)
- `/community/recipes/:id` — recipe permalink (opens the recipe modal)
- `/community/tips/:id` — tip permalink (expands that tip)

---

## Mental model

```
Today (what matters now)
  └── My Baby (development + health)
  └── My Care (her recovery)
  └── Essentials (life admin + commerce)
  └── Community (connection)
```

---

## Page hierarchy

### Today (`/`)

1. Purpose line — what Yarn Trails is, in one sentence
2. One-tap jobs — My Baby, Baby book, My Care, Vaccination, Guides, Plus
3. PageHero — editorial mother+baby, personalized greeting
4. Birth date / baby name (onboarding if missing)
5. This week's focus — 1–3 cards (milestone, mom care, editorial)
6. Current month preview
7. Month timeline carousel — current month ±2, link to full timeline
8. Assistant panel (existing)

### My Baby (`/baby`)

1. PageHero — developmental moment
2. Compact strip — guide sentence plus a month pill (links to the current month). On a phone the band has no empty padding under it; baby book band (stories / flipbook — album and voice live in book tabs)
3. **CurrentMonthPanel** — checkable milestone preview for current month
4. **DIYPreviewStrip** — DIY carousel (easiest first, mixed categories)
5. **CarePreviewTeaser** — bath/massage guides linking to `#care`
6. **FirstsCarousel** — life firsts (`#moments`) — swipeable 17 moments + capture
7. Monthly Milestones — 6 months at a time (4 recent + current + next), paginated Earlier / Later through all 36

### My Care (`/mom-care`)

1. PageHero — serene self-care
2. MomCareTips (existing) — timeline + topic tabs

### Essentials (`/essentials`)

1. PageHero — premium flat-lay
2. Hub cards — Shopping, Travel, Vaccination

### Community (`/community/:tab`)

1. PageHero — diverse mothers
2. Tab bar + feeds (existing)

---

## Account & auth (not in primary nav)

Reachable from the top bar and from direct URLs. They are not in the mobile bottom bar.

| Label | Route | Purpose |
|-------|-------|---------|
| Sign in | `/login` | Email + password: sign in or create account |
| Create account | `/signup` | Same form as `/login` |
| Verify email | `/verify-email` | Optional 6-digit code; skippable when signed in |
| Account | `/account` | Parent hub: snapshot KPIs, app shortcuts, profile, baby, membership, data (`RequireAuth`) |
| Feedback | `/feedback` | Product feedback — topic cards + optional note; footer + Account |
| Admin | `/admin` | Staff/admin center |

See [`docs/auth-membership-admin.md`](auth-membership-admin.md) for the shared continue form and optional verification.

---

## Mobile bottom nav

Today · Album · Community · Baby · More. Essentials, Shopping, Travel, and Vaccination light Baby. On a phone, product screens end in one line: Privacy, the medical disclaimer, and Sources. Guides, company, legal, Plus, and the sources page keep the full footer. From 769px up, every public page keeps the full footer. Premium stays in the header and in that footer.

---

## `navSectionFromPath` mapping

| Path prefix | Section |
|-------------|---------|
| `/`, `/month/` | `today` (home dashboard + month detail) |
| `/baby/book`, `/book/` | `book` |
| `/baby` | `baby` |
| `/mom-care` | `momCare` |
| `/essentials`, `/shopping`, `/travel`, `/vaccination` | `essentials` |
| `/community` | `community` |
| `/progress` | `progress` (footer only) |
| `/sources` | `sources` (footer only) |
| `/pricing` | `premium` (footer only) |

---

*Last updated: September 2026*
