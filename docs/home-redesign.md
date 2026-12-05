# Home Redesign — Today Dashboard

> `/` answers one question on a phone: what matters with my baby this week. Not a 36-tile wall.

**Visual system:** Daybreak palette and type in [`design-system-2026.md`](design-system-2026.md#color-system). Today has its own stylesheet, `src/styles/today.css` (classes prefixed `td-`). It does not use `PageHero` or `PageSection` bands.

---

## Layout (top to bottom)

### 1. Hero

**Today mode** (logged in, or birth date set) — `TodayHero.jsx`:

- **Eyebrow:** time-aware greeting — "Good morning" / "Good evening"
- **Title (H1):** age line — e.g. *"Your baby is 5 months old"*
- **Subtitle:** *"Here's what matters this week."*
- **This month card:** peach card with `Month {n}`, the month title, its summary, a ring showing checked / total milestones, and **Open month** → `/month/:n`. The whole card is the link.
- **Name:** one field, “Name or nickname”, shown only while the name is empty. It saves on blur and does not require a birthday. Once a name is stored, later edits stay in the header child sheet.
- **Birth date:** one quiet row — label, the date ("10 Jun 2026") and **Change**, which opens the birth-date picker (below). It is already set, so it does not lead. A date does not require a name.
- **Logged out:** link **Create a free account to keep it** → `/signup`.
- **Phone order:** headline → this month → birth date. **≥960px:** copy and birth date left, month card right.

**Welcome mode** (`!user && !birthDate` — first visit, logged out) — `WelcomeHero.jsx`:

- **Chip:** "Free · Newborn to 3 years"
- **Title (H1):** *"See this month with your baby."* (`HOMEPAGE_COPY.h1`). The last two words carry a coral yarn underline (`.td-mark`). The brand tagline stays on the logo and in Organization schema, not as the homepage H1.
- **Subtitle:** *"Milestones, vaccines, and memories in one place. Free to start. A range, not a race."*
- **Primary action:** a white card. A **Name or nickname** field sits above a plum **Choose the date** button, which opens the birth-date picker (below). The name saves on blur and is optional; the date is what leaves welcome mode. Hint: *"A name is optional. The date opens this month on this phone."* Link under it: **Create a free account to keep it** → `/signup`. `TrustStrip` with privacy note. The hero does not start a Plus trial.
- **Photo:** `pageImages.home` in a 32px-radius frame with three feature tags on it (This month · Vaccination · Baby book). The tags are decorative and `aria-hidden`; the jobs grid below is the real nav. Phone: photo after the action. **≥960px:** photo right, 4:5.
- **SEO:** `usePageMeta` with homepage title/description from `SEO_DEFAULT_TITLE` / `SEO_DEFAULT_DESCRIPTION` (`Baby milestones and vaccines | Yarn Trails`). Visible H1 and prerender H1 are the same sentence. Prerender injects the welcome body into `dist/index.html`. Locale signals are `en-IN` / `en_IN`; the free offer in schema is INR. Operating system in schema is Web until store apps ship.

### Birth-date picker (`BirthDatePicker.jsx`)

Replaces the browser's date field on Today. A sheet that rises from the bottom on a phone and is a centred card from 640px.

- **Year chips** (this year and four back) and **month chips** (all twelve; months after today are disabled). Changing either carries the chosen day along.
- **Day grid**, Sunday first. Today has a coral ring, the chosen day is plum, days after today are disabled. **Born today** jumps to today.
- **What the day means**, shown before anything is saved: the weekday and date, the age ("5 months, 19 days old"), and the month it opens ("Month 6: Half Birthday!").
- **Confirm:** *See month N*. Closing, Escape or tapping outside saves nothing.
- **Keyboard:** arrow keys move by day and week across month ends, Home and End go to the ends of the month, Tab stays inside the sheet, and focus returns to the button on close.

Date logic is in `src/utils/birthDate.js` (calendar days, never timestamps). Styles: `src/styles/birth-date-picker.css` (`bdp-` classes). The Account page still uses the plain date field.

### 2. What Yarn Trails does (`HomeJobs.jsx`)

Directly under the hero. Six taps, each an icon in a tile filled with the job's category hue:

My Baby · Essentials · My Care · Baby book · Guides · Plus

- **Welcome:** purpose sentence (`HOMEPAGE_COPY.purpose`) as the section headline, then tiles with label and detail (Milestones, free · Shopping, travel, vaccines · Your recovery · 5 stories free · Read by month · Unlimited stories and the 3D book). Two columns on a phone, three from 640px.
- **Today:** `compact` — icon and label only, three across on a phone, six from 640px. No purpose sentence.
- **Under the tiles, every visit:** one quiet sentence (`homePlusLine`). Basic: “Basic is milestones, vaccines, recovery, and 5 stories. Plus is unlimited stories, the full 3D book, your voice, HD photos, and family seats.” When Plus is already on the account: “Plus is on this account: …” The 5 comes from `ENTITLEMENT_LIMITS.storiesTotal`.

Labels match the crawler links in `homepageBodyHtml()`. Colours come from `tone` on each entry in `HOME_JOBS`. The welcome photograph and its three floating labels stay decorative; they are not where Plus is explained.

### 3. This week's focus (`TodayFocus.jsx`)

Today mode only. Four tinted cards, no photos. One column on a phone, two from 640px, four from 1100px.

| Card | Hue | Source | Link |
|------|-----|--------|------|
| This week's tip | Butter | `weeklyTips` for the current week of the month | `/month/:n` |
| Vaccination | Mint | `summarizeNextVaccines()` over the chosen schedule and the logged doses | `/vaccination` |
| For you | Rose | Postpartum age line | `/mom-care` |
| DIY activities | Sky | Current month | `/month/:n#diy` |

The vaccination card names the doses on the schedule around now, or the next ones with the age they are commonly given. Earlier doses with no record are described as not yet logged — never as missed or overdue. The old no-birth-date "Editorial" Plus teaser is gone.

### 4. Current month preview (`CurrentMonthPanel.jsx`)

- **Today (compact):** full list for this month, physical then emotional, **checked stay visible** (strike). Phone: in-card scroll with a bottom fade. **≥960px on Today:** two columns, no inner scroll. Whole row is the 56px tap. Footer **View all milestones →**.
- **My Baby (full):** 4-item preview, prefers unchecked; header link + summary stay.
- Tick control: **20px round** check. Inline checkboxes — same `checkedItems` / `toggleCheck` as month detail.
- **Welcome / no birth date:** Month 1 sample with a banner to set the birth date.

### 5. Welcome copy (welcome mode only)

Same words as prerender (`homepageCopy.js`): the intro paragraph, then *What Yarn Trails is*, *Who it is for* and *What you can do free* as three white cards (one column on a phone, three from 960px), then the crawler links as pills. Logged-in Today does not show this block.

### 6. Baby book (`BookPortal.jsx`)

The one plum card on Today — plum gradient, gold button, the book's pink cover, and the title in Newsreader italic (the book's story voice). *"A year you can hold."* The line under it is `bookPlusLine`: “Basic includes 5 stories. Plus is unlimited stories, the full 3D book, your voice, HD photos, and family seats.” When Plus is already on the account, that line says Plus is on this account. **Open the baby book** → `/baby/book`.

Logged out, the card also carries the only trial line on the page: *"Start your 7-day Premium preview — no card required during early access."* with **Create free account** and **Preview without an account**. It replaces the ink quote band (`EditorialBand`, still used on `/premium`).

### 7. Continue your journey (`Timeline` carousel)

- Props: `collapsed`, `variant="carousel"`, `rangeStart`, `rangeEnd` — show current month ±2 only
- Horizontal carousel: prev/next arrows, dot indicators, auto-centers on current month
- Swipe on mobile; keyboard left/right when track is focused
- Link in section header: **View full timeline →** `/baby`
- Card face: **4:3 still** for current and past months. Resolution: user album photo (`photo_month`) → owned still in `public/images/journey/month-NN.jpg` (`getJourneyCardImage`). Future months stay number + title only. Same card on My Baby’s grid. No upload on the carousel.

### 8. Life firsts

- **Not on Home** — lives on **My Baby** only (`FirstsCarousel`, `#moments`). Today links to the baby book and full timeline, not firsts capture.
- Spec: [`docs/first-moments-ui-design.md`](first-moments-ui-design.md)

### 9. Save your progress (`ConversionBand`)

Logged out with a birth date set: one white card at the end — *"Save your progress across devices…"* · **Create free account** · **Explore Premium**.

### Not on Home

The DIY preview strip (`DIYPreviewStrip.jsx`) lives on **My Baby** only.

### Assistant panel

Unchanged — floating on home.

---

## Empty state (no birth date)

**Welcome mode** (logged out): the welcome hero, the jobs grid, a Month 1 sample, the welcome copy, and the baby book card. The journey carousel stays hidden until a birth date is set.

**Logged-in, no birth date:** greeting hero with the birth-date row, compact jobs, and the Month 1 sample.

---

## Visual rhythm

One warm-paper canvas with a soft peach and lilac wash behind the hero. No full-width colour bands and no scroll-synced background. Sections are separated by space (44px on a phone, 72px on desktop) and by the cards themselves: white for lists, a category tint for the focus cards, peach for this month, plum for the book.

---

## CSS

`src/styles/today.css`, loaded after `editorial-system.css`:

- `.td` — page wrapper and wash · `.td-wrap` — 1120px column with the page gutter
- `.td-tone-*` — sets `--tone-bg` / `--tone-ink` for a tile or card · `.td-tile` — icon tile
- `.td-hero`, `.td-start`, `.td-dob`, `.td-month`, `.td-ring`, `.td-visual`, `.td-float` — hero (the picker itself is `bdp-` in `birth-date-picker.css`)
- `.td-jobs`, `.td-job` — jobs grid (`.td-jobs--compact` on Today)
- `.td-focus` — focus cards · `.td-intro` — welcome copy · `.td-portal` — baby book card · `.td-cta` — sign-up card

---

## Shipped files

- `src/pages/Home.jsx`
- `src/components/WelcomeHero.jsx`, `TodayHero.jsx`, `BabyNameField.jsx`, `HomeJobs.jsx`, `TodayFocus.jsx`, `BookPortal.jsx`
- `src/components/BirthDatePicker.jsx`, `src/utils/birthDate.js`, `src/styles/birth-date-picker.css`
- `src/components/CurrentMonthPanel.jsx`, `Timeline.jsx` (`collapsed`, `variant="carousel"`), `SectionHeader.jsx`, `ConversionBand.jsx`, `TrustStrip.jsx`
- `src/data/homepageCopy.js` — welcome copy and `HOME_JOBS`
- `src/utils/vaccines.js` — `summarizeNextVaccines()`
- `src/styles/today.css`

---

*Last updated: November 2026*
