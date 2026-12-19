# Home Redesign — Today Dashboard

> `/` answers one question on a phone: what matters with my baby this week. Not a 36-tile wall.

**Visual system:** Daybreak palette and type in [`design-system-2026.md`](design-system-2026.md#color-system). Today has its own stylesheets (classes prefixed `td-`): `src/styles/today.css` is the layout, `src/styles/today-motion.css` is the soft-clay surfaces and everything that moves. It does not use `PageHero` or `PageSection` bands.

**Look (chosen by the owner, 16 Dec 2026):** soft clay. Cards are opaque, rounded and slightly puffy, with an inner highlight and a coloured shadow under them; icon tiles are saturated blobs with a white icon; main buttons are plum pills. Photographs sit in a thick warm-white frame. The owner picked this from a working sample of three looks (frosted glass, soft clay, a mix); glass is not used on Today.

**One idea holds the page together: the yarn trail.** The coral underline in the headline unravels into a thread that draws itself down the page as the reader scrolls, crosses every gap between sections, and ends in a ball of yarn. See [Motion](#motion).

---

## Layout (top to bottom)

### 1. Hero

**Today mode** (logged in, or birth date set) — `TodayHero.jsx`:

- **Eyebrow:** time-aware greeting — "Good morning" / "Good evening"
- **Title (H1):** age line — e.g. *"Your baby is 5 months old"*
- **Subtitle:** *"Here's what matters this week."*
- **Title underline:** the words after " is " ("5 months old") carry the yarn underline; the thread starts from its end. The thread reads where the underline ends from the drawn line itself and leaves in the same direction, at the same width (`--td-yarn`), so the two are one strand at any size of type.
- **This month card:** a picture card. The month's still (`journeyStillSmall`, 640 and 960px WebP) fills the top of a warm-white frame; a clay plate over its lower edge holds `Month {n}`, the month title, its summary (two lines), a ring showing checked / total milestones, and **Open month** → `/month/:n`. The ring draws from empty and the count rolls up once. The whole card is the link, and it leans toward a mouse.
- **Tint:** the app's backdrop follows the time of day while Today is open (`data-daypart` on `<html>`, set by `Home.jsx`): peach and lilac in the morning, marigold in the afternoon, lilac and rose in the evening. Same light theme.
- **Name:** one field, “Name or nickname”, shown only while the name is empty. It saves on blur and does not require a birthday. Once a name is stored, later edits stay in the header child sheet.
- **Birth date:** one quiet row — label, the date ("10 Jun 2026") and **Change**, which opens the birth-date picker (below). It is already set, so it does not lead. A date does not require a name.
- **Logged out:** link **Create a free account to keep it** → `/signup`.
- **Phone order:** headline → this month → birth date. **≥960px:** copy and birth date left, month card right.

**Welcome mode** (`!user && !birthDate` — first visit, logged out) — `WelcomeHero.jsx` with `home/HeroScenes.jsx`:

- **Banner.** On a phone the photograph runs edge to edge under the header, a little over half the screen tall (`clamp(340px, 56svh, 520px)`), with the chip, the headline and the subtitle on it over a plum fade. From 960px the layout is split: words and the birth-date card on the left, the pictures in a framed 4:5 stage on the right.
- **Scenes.** Four pictures take turns every 5.4 seconds with a slow drift: `home` first (the page's largest picture), then `momCare`, `essentials`, `baby`. Each has a pill (This month · My Care · Essentials · Album); the active pill shows its label and fills as its turn runs. Tapping a pill shows its picture. A pause button stops the turns. They also stop while a mouse is over the banner, while the banner is off screen, and never start for people who ask for less motion. Only the first picture loads with the page; each of the others is fetched just before its turn.
- **Chip:** "Free · Newborn to 3 years"
- **Title (H1):** *"See this month with your baby."* (`HOMEPAGE_COPY.h1`). The last two words carry the coral yarn underline (`home/YarnUnderline.jsx`), which draws itself on load and is where the thread starts. The brand tagline stays on the logo and in Organization schema, not as the homepage H1.
- **Subtitle:** *"Milestones, vaccines, and memories in one place. Free to start. A range, not a race."*
- **Primary action:** a clay card that overlaps the banner's lower edge on a phone, so **Choose the date** is on the first screen (checked at 390×844 and 360×640). A **Name or nickname** field sits above the plum **Choose the date** button, which opens the birth-date picker (below). The name saves on blur and is optional; the date is what leaves welcome mode. Hint: *"A name is optional. The date opens this month on this phone."* Link under it: **Create a free account to keep it** → `/signup`. `TrustStrip` with privacy note. The hero does not start a Plus trial.
- **First HTML.** The banner's first photograph is also in the prerendered home page (`homepageHeroHtml()` in `homepageCopy.js`, sized by `.seo-hero` in `index.html`), so it starts loading with the document instead of waiting for the app's code. Both copies use the same `sizes` (`HOME_HERO_SIZES`), so the browser fetches one file. Without this the largest paint on a slow phone was about 4.8s; with it, about 0.9s. If the banner's height changes, change `.seo-hero` with it.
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

Directly under the hero. Five taps:

My Baby · Essentials · My Care · Album · Guides

Plus is not sold on Today (removed 2026-12-15). It keeps its own page, reached from the header and the footer, and nothing in the page body names Plus or Premium or links to `/premium`.

- **Welcome:** the purpose sentence (`HOMEPAGE_COPY.purpose`) as the section headline, then five **picture cards**: a photograph in a warm-white frame with a clay label on it (the job's clay icon, its label and detail, an arrow). Pictures: My Baby `baby`, Essentials `essentials`, My Care `momCare`, Album the month 12 still, Guides `community` (`JOB_PICTURES` in `HomeJobs.jsx`). On a phone and a tablet they are a sideways snap carousel with the next card peeking, and the picture stops above the label so a face is never under it. From 960px they are a grid: two wide cards, then three. Cards lean toward a mouse and the picture zooms slowly on hover.
- **Today:** `compact` — a clay tile in the job's tint with its clay icon and label, three and then two sharing the row on a phone, all five in one row from 640px. No purpose sentence.

Labels match the crawler links in `homepageBodyHtml()`. Colours come from `tone` on each entry in `HOME_JOBS`.

### 3. Slide through 36 months (`home/MonthDial.jsx`) — welcome mode only

A visitor can try the product before giving a date. Replaces the Month 1 sample panel on a first visit.

- **Strip:** months 1 to 36, with markers at the three birthdays. It opens on month 6.
- **Card:** that month's still in a frame, and a clay plate with `Month {n}`, the month title, its summary, a ring showing n / 36, the milestone count, and **Open month {n}** → `/month/:n`. The picture cross-fades and the words rise in as the month changes.
- **Input:** a swipe on a phone, a drag with a mouse, a tap on a number, and for the keyboard and screen readers a slider (arrow keys, Page Up / Down for six months, Home, End; `aria-valuetext` reads "Month 9: Problem Solver"). Quick key presses add up.
- **From 960px:** the words and the strip on the left, the card on the right.

### 4. Baby book (`BookPortal.jsx`)

The one plum card on Today — plum gradient, a gold clay button, and the title in Newsreader italic (the book's story voice). *"A year you can hold."* The line under it is *"Stories and photos, month by month."* **Open the album** → `/baby/book`. On a first visit it follows the month dial; on a returning visit it sits straight under the jobs tiles.

A small 3D book (`home/OpeningBook.jsx`) opens as the card scrolls into view: the cover swings back, a page follows it, and the spread shows the project's own month stills with a line each. Stars twinkle behind the words. The book is decoration (`aria-hidden`); the words and the link are the card.

### 4b. From other parents (`home/TodayCommunity.jsx`)

Right after the Album, in the same order as the top bar. Three Mom Feed posts (`pickTodayPosts` in `utils/community.js`): within two months of the baby's age first, then what other parents are liking and commenting on in the last two weeks, then what is new. Each card (`community/CommunityPostTeaser.jsx`) shows type, age, title, two lines, and the newest comment. The card opens the post's page; **Comment** and **Reply** open it at `#comments` with the box ready; the heart works in place. A swipe rail on a phone, three across from 860px. Fewer than three posts: the empty place is a **Share a moment** card to `/community/create`. Hidden when the feed is empty. Shown in welcome mode too.

### 5. Continue your journey (`Timeline` carousel)

- Follows the baby book card, above This week's focus.
- Props: `collapsed`, `variant="carousel"`, `rangeStart`, `rangeEnd` — show current month ±2 only
- Horizontal carousel: prev/next arrows, dot indicators, auto-centers on current month
- Swipe on mobile; keyboard left/right when track is focused
- Phone (≤640px): the track runs the full screen width (cards go off the screen's edges, never cut 32px in), 160px cards with the current one centred, and the arrows sit in the dots row (‹ · dots · ›), not over the cards. The track has room below for the clay shadows at every width.
- Link in section header: **View full timeline →** `/baby`
- Card face: **4:3 still** for current and past months. Resolution: user album photo (`photo_month`) → owned still in `public/images/journey/month-NN.jpg` (`getJourneyCardImage`). Future months show their still too, softened, with a **Coming up** tag (`timeline-card--upcoming`, 320px WebP), so every card has one shape; the same on My Baby’s grid. A photo that will not load (a damaged Album upload) falls back to the month's own still, then to the number card; its alt text never spills over the card. No upload on the carousel.

### 6. This week's focus (`TodayFocus.jsx`)

Today mode only. Four clay cards in their category tint, each with a clay icon, no photos. One column on a phone, two from 640px, four from 1100px.

| Card | Hue | Source | Link |
|------|-----|--------|------|
| This week's tip | Butter | `weeklyTips` for the current week of the month | `/month/:n` |
| Vaccination | Mint | `summarizeNextVaccines()` over the chosen schedule and the logged doses | `/vaccination` |
| For you | Rose | Postpartum age line | `/mom-care` |
| DIY activities | Sky | Current month | `/month/:n#diy` |

The vaccination card names the doses on the schedule around now, or the next ones with the age they are commonly given. Earlier doses with no record are described as not yet logged — never as missed or overdue. The old no-birth-date "Editorial" Plus teaser is gone.

### 7. Current month preview (`CurrentMonthPanel.jsx`)

- **Today (compact):** full list for this month, physical then emotional, **checked stay visible** (strike). Phone: in-card scroll with a bottom fade. **≥960px on Today:** two columns, no inner scroll. Whole row is the 56px tap. Footer **View all milestones →**.
- **My Baby (full):** 4-item preview, prefers unchecked; header link + summary stay.
- Tick control: **20px round** check. Inline checkboxes — same `checkedItems` / `toggleCheck` as month detail.
- **Logged in, no birth date:** Month 1 sample with a banner to set the birth date.
- **Welcome mode:** not shown. The month dial above is the sample.

### 8. A range, not a race (`home/TrailBand.jsx`) — welcome mode only

A wide framed photograph (`community`) between the album card and the welcome copy. The line *"A range, not a race."* sits on it in two halves that slide in opposite directions as it passes, with the picture moving at its own speed. Under it: *"Educational guidance sourced from WHO, CDC, AAP, and IAP. Every baby keeps their own time."* and three clay chips that count up once: months (`milestones.length`), doses on the India schedule (`INDIA_IAP_VACCINES.length`), life firsts (`FIRSTS.length`). The numbers are read from the data, never typed in.

### 9. Welcome copy (welcome mode only)

Same words as prerender (`homepageCopy.js`): the intro paragraph, then *What Yarn Trails is*, *Who it is for*, *What you can do free* and *Who is behind Yarn Trails* as four clay cards in peach, lilac, mint and sky (one column on a phone, two from 960px) that rise in one after another, then the crawler links as clay pills. Logged-in Today does not show this block.

### 10. Life firsts

- **Not on Home** — lives on **My Baby** only (`FirstsCarousel`, `#moments`). Today links to the baby book and full timeline, not firsts capture.
- Spec: [`docs/first-moments-ui-design.md`](first-moments-ui-design.md)

### 11. Save your progress (`ConversionBand`)

Logged out with a birth date set: one clay card near the end — *"Save your progress across devices…"* · **Create free account**.

### 12. Where the thread ends (`home/TrailEnd.jsx`)

- **Welcome:** the ball of yarn, the journey offer (below), then *"Start with a birth date."*, *"Free on this phone. No account needed."*, the plum **Choose the date** button (the same picker as the hero) and **Create a free account** → `/signup`.
- **Today:** the ball of yarn and the journey offer.
- **The journey offer** (`home/JourneyOffer.jsx`): **Follow the thread** · *Into the Album, with a story read aloud*, and on a keyboard *7 short stops · use ← → or the buttons*. A tap, Enter or → starts it; nothing moves pages before that. After stepping off it reads **Pick up the thread**; once walked, only a quiet **Walk the thread again** link.

### 13. The Album journey (`src/journey/`, `components/journey/`)

Added 2026-12-16. The thread does not stop at the ball: it leads a visitor on through the Album and home again.

- **Start.** The ball rolls off to the right (`html[data-journey='rolling']`, 0.48s) and the Album opens with the journey bar. The lullaby starts softly from that same tap.
- **Stops** (`src/journey/stops.js`; each is a real address, so Back, Forward, reload and a copied link land on the right stop): 1 Months (`/baby/book?view=months`) · 2 Stories (`/baby/book/stories?month=2&listen=1`, which opens the month's story in the reader and reads it aloud) · 3 Print (`?view=print`) · 4 Flipbook · 5 Special pages · 6 Family · 7 Today, where the ball winds the thread back in (`html[data-journey='home']`) and the bar offers **Done**.
- **On screen** (`JourneyLayer.jsx`, loaded only while walking, drawn into `<body>` so it sits over sheets): a dim over the page with a rounded hole round the stop's part, a strand of wool from the ball in the bar up to that part's corner, one loop, along its top and off to the right toward the next stop (`JourneyThread.jsx`), and a clay bar: *n of 7 · name*, a title, one line, Back, **Next**, music on/off, leave. The ball in the bar gets smaller at each stop and is whole again at home. While a sheet is open the bar is a pill at the top.
- **Keys** (`src/journey/keys.js`): → next, ← back, Escape leaves. Not while typing, not in a tab row or slider (they use the arrows), not while a sheet is open. In the story reader the arrows turn its pages, and → past the last page (← before the first) moves the journey.
- **Sound** (`src/utils/journeyMusic.js`): `public/sounds/journey-lullaby.mp3` (the brand lullaby from `marketing/sounds`, mono, 295 KB), looped at 0.18, through Web Audio so it can fade. It drops to almost nothing while any story is read aloud. Mute is kept (`yarntrailsJourneyMute`) and silences the music only.
- **Kept** in `yarntrailsJourney`: `{ status: 'on' | 'done' | 'left', stop }`. Nothing kept means it has not been offered.
- **Less motion:** the thread is drawn at once, the ball does not roll or bounce, the bar does not rise in. Sound is the same.
- **Checks:** `journey-flows.mjs` in the `yarntrails-site-change` skill walks it on desktop and phone (33 checks).

### Not on Home

The DIY preview strip (`DIYPreviewStrip.jsx`) lives on **My Baby** only.

### Assistant panel

Unchanged — floating on home.

---

## Empty state (no birth date)

**Welcome mode** (logged out): the banner, the picture cards, the month dial, the baby book card, the photo band, the welcome copy, and the last ask. The journey carousel stays hidden until a birth date is set.

**Logged-in, no birth date:** greeting hero with the birth-date row, compact jobs, and the Month 1 sample.

---

## Visual rhythm

One canvas, shared with every page: the app's backdrop (`ClayBackdrop.jsx`, `clay.css`) is tinted paper with three large soft-edged colour fields that drift slowly and, on a wide screen, balls of yarn in the side margins. The fields are gradients, not blurred shapes, and are strong enough to read as colour on a desktop. Only the home page has them at full strength; other pages get the calm version (see the design system, "Soft clay, across the site"). The clay cards sit on that colour, not on flat paper. Sections are separated by space (64px on a phone on a first visit, 48px on a returning visit; 96px and 72px on desktop) and by the cards themselves: warm white for lists, a category tint for the focus cards and the job tiles, a framed photograph for this month, plum for the book. The thread runs through the gaps.

---

## Motion

Until 16 Dec 2026 Today had no motion beyond a 2px lift on hover, and this doc ruled out scroll-synced backgrounds. The owner asked for a lively page, so that rule is replaced by these.

| What moves | How | Where |
|---|---|---|
| The yarn thread | A strand of twisted wool (`yarn/YarnStrand.jsx`; the plies are worked out from the path each time the layout changes, not on scroll) on a path built from where the sections sit, shown through a mask whose one long dash slides with the scroll; its tip keeps to about 62% down the screen and reaches the ball of yarn at the foot of the page | `home/YarnTrail.jsx` |
| Parallax | One scroll listener and one frame loop for the page; each watched element gets `--p` (0 to 1 through the screen) and CSS does the rest | `utils/scrollScenes.js`, `hooks/useScrollScene.js` |
| Rise in | A section fades and rises the first time it is seen; siblings follow 80ms apart | `home/Reveal.jsx` on `hooks/useSectionReveal.js` |
| Tilt | A card marked `data-tilt` leans toward a mouse with a soft light under it; one listener for the page; mouse only | `hooks/useTilt.js` |
| Count up | A number rolls to its value once | `hooks/useCountUp.js` |
| Press | Tiles and buttons squash a little and spring back (`--td-spring`) | `today-motion.css` |

Rules:

- **Phone first, 3am still applies.** On a returning visit nothing loops except the colour fields. The scenes, the dial and the band are on the first-visit page.
- **Transforms and opacity only.** No new dependencies.
- **Less motion means none.** With "reduce motion" on: no parallax, no scene changes, no tilt, no rise-in, the thread is drawn whole and the book is shown open. Content and order are the same. Every style that reads `--p` has a resting value (`var(--p, .5)`).
- **The first screen is never hidden waiting to animate.** `Reveal` is for content below it.
- **Layers:** the app's backdrop is under the whole page. Inside `.td`: the thread, then sections, then the birth-date card. The two heroes make no layer of their own, so the thread can pass between the photograph and the words.
- **Speed.** Measured on the built site at phone size with a slow connection and a 4× slower processor (16 Dec 2026): largest paint about 0.9s on both the first-visit and the returning page (0.76s before), layout shift under 0.005. First-visit image weight rose from 21 KB to about 230 KB, because the page now opens on a photograph.

---

## CSS

`src/styles/today.css` (layout), then `src/styles/today-motion.css` (clay and motion), both loaded after `editorial-system.css`:

- `.td` — page wrapper · `.td-wrap` — 1120px column with the page gutter
- `.td-tone-*` — sets `--tone-bg` / `--tone-ink` and the clay blob's `--clay-a` / `--clay-b` / `--clay-glow` · `.td-tile` — clay icon tile
- `.td-hero`, `.td-wh__*` (welcome banner), `.td-scenes`, `.td-scene`, `.td-pill`, `.td-start`, `.td-dob`, `.td-month`, `.td-ring` — heroes (the picker itself is `bdp-` in `birth-date-picker.css`)
- `.td-jobs`, `.td-job` (compact tiles), `.td-jobcard` (picture cards)
- `.td-dial` — month dial · `.td-portal`, `.td-book` — baby book card · `.td-band` — photo band
- `.td-focus` — focus cards · `.td-intro` — welcome copy · `.td-cta` — sign-up card · `.td-end`, `.td-knot` — the ending
- `.td-thread`, `.td-mark` — the yarn · `.td-rv` — rise in · `.td-btn` — plum clay button

---

## Shipped files

- `src/pages/Home.jsx`
- `src/components/WelcomeHero.jsx`, `TodayHero.jsx`, `BabyNameField.jsx`, `HomeJobs.jsx`, `TodayFocus.jsx`, `BookPortal.jsx`
- `src/components/home/TodayCommunity.jsx`, `src/components/community/CommunityPostTeaser.jsx`, `src/styles/community-post.css`
- `src/components/home/` — `HeroScenes.jsx`, `MonthDial.jsx`, `OpeningBook.jsx`, `TrailBand.jsx`, `TrailEnd.jsx`, `YarnTrail.jsx`, `YarnUnderline.jsx`, `YarnKnot.jsx`, `Reveal.jsx`
- `src/hooks/useScrollScene.js`, `useTilt.js`, `useCountUp.js`, `useSectionReveal.js` · `src/utils/scrollScenes.js`
- `src/components/BirthDatePicker.jsx`, `src/utils/birthDate.js`, `src/styles/birth-date-picker.css`
- `src/components/CurrentMonthPanel.jsx`, `Timeline.jsx` (`collapsed`, `variant="carousel"`), `SectionHeader.jsx`, `ConversionBand.jsx`, `TrustStrip.jsx`
- `src/data/homepageCopy.js` — welcome copy, `HOME_JOBS`, and the banner photograph for the first HTML
- `src/data/journeyMonthImages.js` — `journeyStillSmall()`, `journeyStillSet()` · `scripts/build-journey-thumbs.mjs`
- `src/utils/vaccines.js` — `summarizeNextVaccines()`
- `src/styles/today.css`, `src/styles/today-motion.css` · `index.html` (`.seo-hero`)

---

*Last updated: December 2026*
