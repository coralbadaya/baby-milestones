# Yarn Trails Design System 2026

> A comprehensive design system for Gen Z and late millennial parents.  
> **Target:** Parents aged 22–38 with babies 0–36 months.  
> **Philosophy:** Calm utility over visual clutter. Human over clinical.

---

## Table of Contents

1. [Audience Profile](#audience-profile)
2. [Design Philosophy](#design-philosophy)
3. [Color System](#color-system)
4. [Typography](#typography)
5. [Iconography & Imagery](#iconography--imagery)
6. [Spacing & Layout](#spacing--layout)
7. [Components](#components)
8. [Motion & Micro-interactions](#motion--micro-interactions)
9. [Accessibility](#accessibility)
10. [Brand Voice](#brand-voice)
11. [Implementation Guidelines](#implementation-guidelines)

---

## Audience Profile

### Who They Are (2026 — Premium repositioning)

| Segment | Profile | Key Characteristics |
|---------|---------|---------------------|
| **Primary** | Affluent new mothers, tier-1 cities | London, New York, Manchester, Dubai, Abu Dhabi — educated, health-conscious, high income |
| **Secondary** | Late millennials / early Gen Z | Digital-native, values curation over clutter, willing to pay for concierge quality |

### Behavioral Insights

- Expect **editorial quality** — magazine, not checklist
- Pay for **curation and sequence**, not more features
- One-handed, low-light usage still applies (3am feeds)
- Reject crude UI and stock baby clichés

### Usage Context (Critical for UX)

The primary usage state:
- Half asleep
- Holding a baby
- One hand free
- Low light (3am feeds)

**Every screen must assume this context** — even in premium positioning.

### Mobile-first, elite

The phone is the layout. Check a parent screen at **390px** before widening it.

| Do | Don't |
|----|--------|
| One primary job, one tap from Today or the bottom bar | Bury the job under a long article or a second nav |
| Touch targets ≥ 56px, type readable at arm’s length | Targets that need a precise tap |
| Generous `--space-6` / `--space-8` even on a phone | Cramming the desktop page into the width |
| Heroes and sheets that grow with their copy | Fixed-height heroes that clip buttons |
| Calm space — a few large choices | A dense grid of every feature |

---

## Quiet Luxury (shipped)

Extension of warm minimalism for affluent tier-1 mothers.

| Element | Spec |
|---------|------|
| Display type | **Newsreader** serif — `--font-display` |
| Body type | **Manrope** — `--font-body` |
| Heroes | `<PageHero>` with AI art-directed photography |
| Nav | 7 journey links (desktop): Today · My Baby · Book · My Care · Essentials · Community · Guides; mobile bottom bar: Today · Baby · Essentials · Book · More |
| Spacing | Generous `--space-8` section gaps |
| Premium | Teaser gates, invitation tone — see `docs/monetization-strategy.md` |

---

## Design Philosophy

### Core Principles

| Principle | Description |
|-----------|-------------|
| **Calm Utility** | Function over decoration. Every element earns its place. |
| **Exhaustion-Aware** | Design for the worst case: tired, one-handed, dim lighting. |
| **Human Warmth** | Soft, approachable, never clinical or sterile. |
| **Inclusive by Default** | Gender-neutral, diverse, accessible. No "mom-coded" clichés. |
| **Forgiving Design** | Every action is reversible. Mistakes are easy to fix. |

### Anti-Patterns to Avoid

| Avoid | Reason |
|-------|--------|
| Gamification | Exhausted parents don't need achievement pressure |
| Ad-dense layouts | Visual noise increases cognitive load |
| Deep navigation hierarchies | 3am logging must be one-tap |
| Pastel baby clichés | Cloud décor, storks, pacifier motifs feel dated |
| Small touch targets | Shaky hands misfire constantly |
| Linear animations | Feels robotic; use spring physics instead |

### Design Direction

**Warm Minimalism** meets **Biophilic Sophistication**

Move away from:
- Clinical white spaces
- Primary-colored baby aesthetics
- Pinterest perfection
- Feature-stacked complexity

Move toward:
- Layered earth tones
- Organic textures
- Editorial photography
- Single-purpose screens

---

## Color System

### Philosophy

**Daybreak** — warm paper, dusk-plum ink and actions, coral and marigold for warmth, and one soft hue per parent job. The baby book uses the same palette with lilac as its own hue; it is no longer a separate dark "twilight" product. Replaces Wool & Trail (moss on cool mist), which read as cold and clinical next to a family photo.

**Source of truth:** [`src/styles/global.css`](../src/styles/global.css) `:root` tokens. Earlier plan, now superseded: [`yarntrails-retheme-plan.md`](yarntrails-retheme-plan.md).

### Primary Palette

| Token | Name | Hex | Usage |
|-------|------|-----|-------|
| `--coral-primary` / `--brand-trail` | Dusk plum | `#2D1F4E` | Buttons, links, focus, active nav |
| `--coral-primary-light` | Plum tint | `#E9E4F3` | Active pills, info notes |
| `--coral-primary-dark` | Plum deep | `#1A1432` | Hover on primary |
| `--brand-heart` | Coral | `#FF6F4F` | Logo heart, progress, the yarn underline — never small text |
| `--brand-heart-deep` | Coral deep | `#C9432A` | Coral as text (eyebrows, the wordmark) |
| `--brand-gold` | Marigold | `#E5A93B` | Plus, progress end-stop |

Filled buttons are plum, not coral: coral bright enough to feel warm fails 4.5:1 under white text, and a page of red-orange buttons reads as alarm at 3am.

### Category hues

One soft fill and one deep ink per job. The ink passes 4.5:1 on white. Use them for icon tiles, chips and the tinted cards on Today — not for full-width page bands.

| Tokens | Fill / ink | Job |
|--------|-----------|-----|
| `--peach` / `--peach-dark` | `#FFE3D8` / `#C9432A` | Baby, this month |
| `--mint` / `--mint-dark` | `#D5F2E3` / `#157A56` | Vaccination, success |
| `--rose` / `--rose-dark` | `#FFDDE7` / `#BF3A66` | Mother's care |
| `--lavender` / `--lavender-dark` | `#E7DEFB` / `#6B4FC8` | Baby book, memories |
| `--baby-blue` / `--baby-blue-dark` | `#DCE9FD` / `#2F62C9` | Guides, play |
| `--gold` / `--gold-dark` | `#FFECC0` / `#8F6200` | Tips, food |

### Neutrals

| Token | Hex | Usage |
|-------|-----|-------|
| `--cream` | `#FBF8F4` | Page background (warm paper) |
| `--cream-dark` | `#F3EDE5` | Subtle fills |
| `--sand` | `#F7F2EB` | Muted strips |
| `--mushroom` | `#E4DDD4` | Borders, disabled |
| `--text-primary` | `#1F1836` | Headings, body |
| `--text-secondary` | `#4E4763` | Meta, subtitles |
| `--text-light` | `#6E6883` | Captions |
| `--white` | `#FFFFFF` | Cards, modals |

Page-band surfaces (`--surface-care`, `--surface-vaccines`, …) are near-white tints. Colour lives in tiles and cards.

### Semantic

| Token | Hex |
|-------|-----|
| `--success` | `#157A56` |
| `--warning` | `#B7791F` |
| `--error` | `#C93A3A` |
| `--info` | `#2F62C9` |

Legacy aliases (`--coral-sage`, `--brand-terracotta` → primary) map to the tokens above.

### Shape

Radii run 10 / 14 / 18 / 24 / 32px (`--radius-xs` … `--radius-xl`). Cards are 24px, hero cards 32px, buttons and nav links are pills. Shadows are wide, soft and plum-tinted. No square panels.

### Not yet moved

The DIY image manifest (`src/data/diyImageManifest.js`), the 3D album document (`src/book/albumHtml.js`) and the Expo app in `mobile/` still carry earlier colours.

### Guide topics

Each guide topic takes one hue: default plum, milestones coral, vaccines mint, food gold, play sky, care teal (`#0E7490`), mom rose, memories lilac, compare slate. White on the accent, the dark shade on the tint, and the accent on paper all pass 4.5:1. Values live in `src/data/guideThemes.js` and are written out again in `global.css` for the guide tags and `.guide-article--theme-*`; change both together.

On phones (≤640px) the Guides library is built for the thumb: the topic buttons are one sliding row of 44px pills, with the right edge faded so a cut-off pill reads as "slide for more", and the chosen topic is scrolled into view when a `?tag=` link opens the page. Guide cards put the icon beside the words and keep the summary to three lines. A guide's links to the rest of the site (`GuideQuickLinks`, `.guide-quick-links`) are pills in the topic's colour: wrapped and centred on desktop, one sliding row on phones.

### Icons and share image

Favicons and app icons are the Milestone Trail drop-in set: a cream thread on a plum tile. `favicon-16.svg` uses a heavier stroke and one dot so the mark still reads at 16px. `npm run generate:brand` refreshes the share image and the cream placeholder from `public/brand/yarntrails-mark.svg`. It does not redraw the icons.

### Dark Mode

**Deferred** — not shipped. Light palette only. Do not add `prefers-color-scheme: dark` overrides until explicitly designed.

### Accessibility Requirements

- All text must meet **WCAG 2.1 AA** contrast (4.5:1 for normal text, 3:1 for large)
- Never use color alone to convey meaning (pair with icons or text)
- Do not use yarn gold for small body text
- Test palettes under low light, glare, and colorblind simulations

---

## Typography

### Philosophy

**Bricolage Grotesque** for display — a warm, modern grotesque with enough character to carry a headline — and **Manrope** for UI body. **Newsreader** is the baby book's story voice only: story text, chapter quotes, blessings, and the album title (also on the card on Today that opens the book).

### Font Stack

| Role | Primary | Fallback |
|------|---------|----------|
| Display | **Bricolage Grotesque** (500–800) | Manrope, system-ui, sans-serif |
| Body | **Manrope** | system-ui, sans-serif |
| Story voice (baby book) | **Newsreader** | Georgia, serif |

```css
--font-display: 'Bricolage Grotesque', 'Manrope', system-ui, sans-serif;
--font-body: 'Manrope', system-ui, sans-serif;
```

### Type Scale

Based on a 1.25 ratio with ~15–16px base.

| Token | Size | Weight | Line Height | Usage |
|-------|------|--------|-------------|-------|
| `--text-xs` | 11–12px | 400–500 | 1.5 | Captions, timestamps |
| `--text-sm` | 13px | 400 | 1.5 | Secondary text, labels |
| `--text-base` | 15px | 400 | 1.65 | Body text (minimum for mobile) |
| `--text-md` | 17px | 500 | 1.5 | Emphasized body |
| `--text-lg` | 19px | 600 | 1.4 | Card titles, section headers |
| `--text-xl` | 22px | 600 | 1.3 | Page section headers |
| `--text-2xl` | 28px | 600 | 1.15 | Page titles |
| `--text-3xl` | 34px | 600 | 1.15 | Hero headlines |

Display headings are weight 700 with `letter-spacing: -0.025em`; the Today hero goes to `-0.04em`.

### Typography Rules

1. **Minimum 15–16px** for body text on mobile (CRITICAL for tired eyes)
2. **High contrast** between text and background
3. **Left-align** body text (no justify, no center for paragraphs)
4. **Line length** max 65–75 characters for readability
5. **No all-caps** for more than 2 words (accessibility + readability)

---

## Brand / Logo

**Product name:** Yarn Trails. **Tagline:** `The art of early motherhood`. SEO title/description live in `src/constants/brand.js`. Full spec: `docs/brand-identity.md`.

### Mark

**Milestone Trail** — one plum yarn loop (`--coral-primary`) that runs on into three dots: yarn gold, yarn gold, then heart coral. In the wordmark "Yarn" is ink and "Trails" is coral deep. The header mark is 27px; the 16px favicon uses a heavier stroke and one dot.

| Asset | Path |
|-------|------|
| Master mark | `public/brand/yarntrails-mark.svg` |
| Lockup | `public/brand/yarntrails-logo.svg` |
| React | `src/components/CoralLogo.jsx` |
| Generated icons/OG | `public/` via `npm run generate:brand` |

### Usage

```jsx
import CoralLogo from './CoralLogo';

<CoralLogo variant="lockup" size={32} tagline="for parents" />
<CoralLogo variant="lockup" size={28} tagline={null} />
<CoralLogo variant="mark" size={24} />
```

| Placement | Spec |
|-----------|------|
| Header | Lockup at 27px: mark + **Yarn Trails**, no tagline |
| Footer | Lockup: **Yarn Trails** only (long tagline in footer copy below) |
| Favicon | `/favicon.svg` (plum tile). 16px uses `/favicon-16.png` |

### Rules

| Do | Don't |
|----|-------|
| Use `CoralLogo` for brand | Use `Icon name="baby"` as logo |
| Min size 24px for mark | Heavy gradients or 3D effects |
| Keep clear space ~8px around mark | Storks, pacifiers, stock baby clipart |

### Top navigation (desktop, shipped)

One row, 56px tall (`--header-height`). Logo, six journey links, Sign in/Account, and Plus. The page uses the full width under the bar. Phones keep this short logo bar and the bottom nav.

The bar is warm paper at 86% with a backdrop blur. A section with several pages opens a floating menu: white, 18px radius, soft shadow. Each row is the page's own title.

| State | Treatment |
|-------|-----------|
| Default | `--text-secondary`, no fill |
| Hover | `--text-primary` on a faint ink pill |
| Active | Plum text on a `--coral-primary-light` pill |
| Menu row, current page | Same plum-tint pill |
| Plus | Filled plum pill — `.header-cta` |

CSS: `.header`, `.header-item`, `.header-menu` in `global.css`. Mobile `.mobile-nav`: blurred white bar; the active item is bold with a filled coral icon. The Book disc is a plum gradient with a gold icon.

---

## Iconography & Imagery

### Icon Style (shipped — Phosphor Duotone)

| Attribute | Specification |
|-----------|---------------|
| Library | **Phosphor Icons** (`@phosphor-icons/react`) |
| Weight | **Duotone** by default — a solid outline with a soft tinted fill, so icons hold their shape on a phone |
| Small or line glyphs | **Bold** under 16px, and always for arrows, carets, ticks and close |
| Bottom nav | **Regular**, **Fill** when active |
| Colour | `currentColor`. On Today, icons sit in a 48–52px rounded tile filled with the job's category hue |
| Component | `src/components/Icon.jsx` |
| Map | `src/utils/phosphorIconMap.js` |

**Do not** use Twemoji PNGs in UI chrome. Legacy Twemoji remains only in `ActivityIllustration` SVG embeds (migration pending).

### Icon Style (legacy reference)

**Icon Characteristics:**
- Rounded corners on all terminals
- Soft curves, never sharp angles
- Consistent optical weight
- Clear at small sizes

### Photography Style

**Editorial, Not Stock**

| Do | Don't |
|----|-------|
| Real moments, imperfect lighting | Staged studio shots |
| Diverse families, all caregivers | Only young white mothers |
| Natural environments, home settings | Clinical or artificially bright |
| Candid expressions, mid-action | Posed, looking-at-camera |
| Warm, desaturated tones | Over-saturated colors |

**Image Treatment:**
- Apply subtle warmth (+5 temperature)
- Reduce saturation slightly (-10%)
- Soft vignette optional
- Never pure white backgrounds

### Illustration Style

If using illustrations:
- Hand-drawn, slightly imperfect lines
- Earth tone palette
- Minimal detail, focus on silhouettes
- No cartoon babies or storks
- Could pass as editorial magazine art

---

## Spacing & Layout

### Spacing Scale

Based on 4px grid with 8px as the primary unit.

| Token | Value | Usage |
|-------|-------|-------|
| `--space-1` | 4px | Tight inline spacing |
| `--space-2` | 8px | Default element spacing |
| `--space-3` | 12px | Related elements |
| `--space-4` | 16px | Card padding, button padding |
| `--space-5` | 24px | Section separation |
| `--space-6` | 32px | Major section gaps |
| `--space-8` | 48px | Page sections |
| `--space-12` | 64px | Hero spacing |

### Layout Patterns

#### Bento Grid

Modular, scannable layout for dashboard content.

```
┌─────────────────┬──────────┐
│                 │          │
│    Primary      │ Secondary│
│    Content      │   Card   │
│                 │          │
├────────┬────────┼──────────┤
│  Card  │  Card  │   Card   │
│   1    │   2    │    3     │
└────────┴────────┴──────────┘
```

- Cards have consistent 16px padding
- Gap: 16px between cards
- Border radius: 16px (large), 12px (medium), 8px (small)

#### Timeline-First Layout

For tracking feeds, sleep, diapers:

```
┌─────────────────────────────────┐
│ ● 2:30 AM  Feed (Left breast)  │
│   Duration: 12 min             │
├─────────────────────────────────┤
│ ● 1:45 AM  Diaper (Wet)       │
├─────────────────────────────────┤
│ ● 11:00 PM Sleep started       │
└─────────────────────────────────┘
```

- Vertical timeline with clear timestamps
- Tap-to-expand for details
- Swipe-to-edit or undo

#### Bottom-Anchored Navigation

Primary navigation at bottom for thumb-zone reach.

```
┌─────────────────────────────────┐
│                                 │
│         Content Area            │
│                                 │
│                                 │
├─────────────────────────────────┤
│  🏠    📊    ➕    🛒    👤    │
│ Home  Track  Log  Shop  Profile │
└─────────────────────────────────┘
```

- 5 max items
- Center action (➕) is primary CTA
- Icons: 24px with labels below
- Active state: filled icon + accent color

### Touch Targets

| Device | Minimum Size |
|--------|--------------|
| iOS | 44 × 44 pt |
| Android | 48 × 48 dp |
| **Coral Standard** | **56 × 56 dp** |

**Why 56dp?** Shaky-handed taps at 3am misfire constantly. Oversized targets reduce frustration.

---

## Components

### Buttons

#### Primary Button

```css
.btn-primary {
  background: var(--coral-primary);
  color: white;
  padding: 14px 24px;
  border-radius: 12px;
  font-weight: 600;
  font-size: 16px;
  min-height: 56px;
  transition: transform 0.1s ease-out, box-shadow 0.15s ease-out;
}

.btn-primary:hover {
  transform: scale(1.02);
  box-shadow: 0 4px 12px rgba(198, 123, 92, 0.3);
}

.btn-primary:active {
  transform: scale(0.98);
}
```

#### Button Variants

| Variant | Background | Text | Border | Usage |
|---------|------------|------|--------|-------|
| Primary | `--coral-primary` | White | None | Main actions |
| Secondary | Transparent | `--coral-primary` | 2px `--coral-primary` | Secondary actions |
| Ghost | Transparent | `--text-secondary` | None | Tertiary actions |
| Danger | `--coral-error` | White | None | Destructive actions |

### Cards

#### Base pattern (shipped)

- **Minimal border:** `1px solid var(--mushroom)` on all sides (`--card-border`); no drop shadow by default
- **Hover:** slightly stronger border + `--shadow-sm` on interactive cards
- **Legacy class:** `.card-accent-top` — still used in JSX; now applies the shared border (no top bar)
- **Radius:** `--radius-lg` (20px) on grid cards

```css
.card-accent-top {
  border: var(--card-border);
  box-shadow: none;
}
```

| Card type | Classes | Border |
|-----------|---------|--------|
| DIY / Care guides | `.content-card.card-accent-top` | Yes |
| Care clothes (full row) | `.content-card--span-row` | Yes |
| Shopping | `.shop-product-card.card-accent-top` | Yes; softer when `.shop-item-checked` |
| Travel tips | `.travel-tip-card.card-accent-top` | Yes |
| Month activities | `.activity-card.card-accent-top` | Yes |

Set category color on the element:

```jsx
style={{ '--cat-color': cat.color, '--cat-bg': cat.bg }}
```

#### Detail modal

- Mobile: bottom sheet, `max-height: min(75dvh, calc(100dvh - 24px))`, scrollable body
- Desktop: centered, `max-width: 480px`
- Close: subtle `×` top-right; title reserves `padding-right: 44px`
- Safe area: `padding-bottom: env(safe-area-inset-bottom)` on mobile

#### Site footer (`Footer.jsx`)

On public routes in `App.jsx`, below `<main className="app-main">`. Admin and the baby book omit it (`footerMode` returns `none`).

| Region | Content |
|--------|---------|
| Brand | Yarn Trails lockup, tagline, newsletter |
| Columns | Explore, Learn, Company, Legal & Trust (`FOOTER_SECTIONS`) |
| Bottom | Social, disclaimer, cookie preferences, copyright |

Phone product screens (`footerMode` `compact`, ≤768px) hide the columns and keep one line: © year · Privacy · Medical disclaimer · Sources, plus Cookie preferences when consent is configured. Guides, company, legal, Plus, sources, and the 404 page keep the full footer on a phone. From 769px up, every public page keeps the full footer.

Mobile: footer `padding-bottom` clears the fixed bottom nav. Print: hidden.

#### Mom postpartum timeline (`MomMilestonesPanel`)

Inside Mom Care (`/mom-care#timeline`):

- Read-only bullet lists (`.mom-milestones-list`) — no checkbox tracking
- Period sections: `.mom-milestones-period` with `.card-accent-top`, lavender accent
- Hero shows postpartum week/month when `babyBirthDate` is set; banner if missing
- **Watch for** blocks: short red-flag bullets; never diagnosis — urge provider contact
- Disclaimer at panel footer; calm, exhaustion-aware copy (see Brand Voice)
- Spec: `docs/mom-milestones-ui-design.md`

#### Card Variants (other)

| Variant | Usage | Special Properties |
|---------|-------|-------------------|
| Log Card | Timeline entries | Swipe actions, undo |
| Stat Card | Dashboard metrics | Large number, trend indicator |
| Tip Card | Advice/guidance | Icon header, expandable |
| Action Card | Quick actions | Single-tap to execute |

### Quick Log Buttons

Single-tap logging for high-frequency actions.

```
┌──────────┐  ┌──────────┐  ┌──────────┐
│   🍼     │  │   💤     │  │   🚼     │
│  Feed    │  │  Sleep   │  │  Diaper  │
└──────────┘  └──────────┘  └──────────┘
```

- **56 × 56dp** minimum
- Haptic feedback on tap
- Success state: brief scale + checkmark
- Most common actions ranked by usage frequency

### Form Inputs

#### Text Input

```css
.input {
  background: var(--surface-primary);
  border: 2px solid var(--coral-mushroom);
  border-radius: 12px;
  padding: 14px 16px;
  font-size: 16px; /* CRITICAL: prevents iOS zoom */
  color: var(--text-primary);
  min-height: 56px;
}

.input:focus {
  border-color: var(--coral-primary);
  outline: none;
  box-shadow: 0 0 0 3px rgba(198, 123, 92, 0.15);
}

.input-error {
  border-color: var(--coral-error);
  animation: shake 0.3s ease-out;
}
```

#### Select (shared component)

Use `src/components/Select.jsx` for all dropdowns. See `docs/ui-design.md` for spec.

### Modal / Bottom Sheet

Mobile: Bottom sheet sliding up from bottom.
Desktop: Centered modal with backdrop.

```css
.bottom-sheet {
  background: var(--surface-elevated);
  border-radius: 24px 24px 0 0;
  padding: 24px;
  padding-bottom: calc(24px + env(safe-area-inset-bottom));
}

.modal {
  background: var(--surface-elevated);
  border-radius: 20px;
  padding: 32px;
  max-width: 480px;
  margin: auto;
}
```

### Toast Notifications

Non-intrusive feedback for async actions.

| Type | Icon | Background |
|------|------|------------|
| Success | ✓ | `--coral-success` at 10% |
| Warning | ⚠ | `--coral-warning` at 10% |
| Error | ✕ | `--coral-error` at 10% |
| Info | ℹ | `--coral-info` at 10% |

```css
.toast {
  padding: 14px 20px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 12px;
  animation: slideIn 0.2s ease-out;
}
```

---

## Motion & Micro-interactions

### Philosophy

Motion is a **design token**, not polish. Every animation communicates meaning, brand, or system state.

### Motion Tokens

| Token | Duration | Curve | Usage |
|-------|----------|-------|-------|
| `--motion-instant` | 100ms | ease-out | Button feedback, hover |
| `--motion-fast` | 150ms | ease-out | Toggles, small state changes |
| `--motion-normal` | 250ms | ease-out | Cards, panels |
| `--motion-surface` | 400ms | ease-out | Home scroll-synced background |
| `--motion-slow` | 400ms | ease-in-out | Page transitions, modals |

### Soft clay, across the site

Since 2026-12-16 every page outside the staff portal wears the soft clay look that began on Today. It lives in `src/styles/clay.css`, loaded last.

- **Backdrop.** `ClayBackdrop.jsx` is mounted once in `App.jsx`: tinted paper, three soft-edged colour fields, and balls of yarn in the side margins from 1180px. It is fixed to the screen and painted under the page (`.app` is its own stacking context), so a page shows it wherever it has no surface of its own. The colour is at full strength on the home page only, where cards and photographs cover most of it. On every other page words sit straight on the backdrop, so it is close to plain paper with a trace of the fields (`.clay-bg--calm`, set from the route; the strength is `--clay-calm`, 0.3). Page bands (`.page-section--*`, `.editorial-band-inline--*`) therefore paint nothing; only the ink band keeps its fill.
- **Tokens.** The radius and shadow tokens are rounder and carry colour, and `--card-border-color` is transparent, so a card built from tokens is most of the way there. `--brand-heart-deep` is `#a8321b`, because small coral type now sits on tinted paper and must still pass 4.5:1.
- **Surfaces.** `clay.css` lists the card classes that get the clay shadow (`--clay-card-shadow`), the small controls that get `--clay-small-shadow`, the fields that are pressed in (`--clay-inset`) and the main buttons that become plum pills (`--clay-plum`). A new card class is added to the matching list. Small controls keep their own outline, because that is how a chosen tab or filter is told apart.
- **Page hero.** `PageHero.jsx` draws the yarn under the last word of the title, and on desktop the photograph is a framed print set down slightly crooked that leans toward the mouse (`data-tilt`) and drifts inside its frame on scroll. A phone keeps the photograph as a banner with a round foot.
- **Reading.** Long reading (a guide, a policy page, the sign-in form) sits on one sheet of clay, never straight on the coloured paper.
- **Staff portal.** `.app--admin` restores the plain tokens and has no backdrop.

### Yarn that looks like wool

Every piece of yarn on the site comes from two shared parts in `src/components/yarn/`, with their styles in `src/styles/yarn.css`. Pictures of yarn are not flat clip-art. First made to look like wool on 2026-12-16; made real on 2026-12-19, because the first version still read as a striped straw and a patterned sphere.

- **Strand** (`YarnStrand.jsx`): drawn as twisted plies. Back to front: a soft shadow on the page, short hairs of loose fibre, the dark between the plies, then the plies themselves: one short slanted stroke for each turn (`twistPath` in `src/utils/yarnPath.js`, a turn every 0.78 of the strand's width), with light on the upper side of each. The plies' round ends reach just past the strand's edge, so its outline is bumpy like rope. `--yarn` is its thickness, `--yarn-wool`, `--yarn-dark` and `--yarn-ply` its colours. The thread down Today, the headline underline and the Album journey's thread all use it. A strand that draws itself is shown through a `<mask>` whose path carries the reveal. `setStrandPath` gives a moving strand its path and twist, and does nothing when the path has not changed. A fixed strand in a stretched picture (the underline) works its twist out again for the size it is shown at. No SVG filter is used on a strand: the thread is as tall as the page.
- **Ball** (`YarnBall.jsx`): a photograph of a real ball of wool, cut out and tinted to each tone: `public/images/yarn/ball-<tone>.webp`, 288px, about 15 KB each. Tones: coral, peach, lilac, butter, mint. Round it are drawn its shadow on the page and an optional loose end (`tail`), which is the same twisted strand. Used by the end of the thread on Today, the journey bar and the balls in the page margins.
- **The photograph:** "Ball of orange yarn" by Philip Estrada, 2015, CC0 (public domain), from Unsplash by way of [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Ball_of_orange_yarn_(Unsplash).jpg). No credit is required. `scripts/yarn-ball/cutout.py` cuts it out and `tint.py` makes the five colours (Python with Pillow); a new tone is a row in `tint.py` and in `yarnGeometry.js`.
- The looks compared: live before, twisted thread with a finer drawn ball, twisted thread with the photographed ball, in `coral/yarntrails-home-samples/realer-yarn/index.html`; the site uses the last. The 2026-12-16 comparison is in `real-yarn/` beside it.

### The Album journey bar

A clay bar fixed above the phone tab bar (centred, 22px up, on desktop): the ball of yarn, *n of 7 · name* in deep coral, a Bricolage title, one line, then the round clay buttons (44px) with **Next** as the plum pill. Over an open sheet it shrinks to a pill at the top. See [`home-redesign.md`](home-redesign.md) §13.

### Today: soft clay and scroll motion

Today (`/`) is the one page with scroll-linked motion and soft-clay surfaces: a thread that draws itself down the page, parallax on photographs, cards that rise in and lean toward a mouse, a month dial, and a book that opens. It uses no animation library: `src/utils/scrollScenes.js` is one scroll listener and one frame loop, and CSS does the movement from a `--p` variable. The rules (what may loop, what reduced motion turns off, how layers stack) are in [`home-redesign.md`](home-redesign.md#motion). The clay tokens (`--clay`, `--clay-plum`, `--td-spring`) are scoped to `.td` in `src/styles/today-motion.css`; other pages keep the flat cards described here.

### Spring Physics

Use spring animations for interactive elements (not linear or ease).

```javascript
// Framer Motion spring config
const springConfig = {
  type: "spring",
  stiffness: 300,
  damping: 30
};
```

### Micro-interaction Patterns

| Interaction | Motion |
|-------------|--------|
| Button tap | Scale to 0.98, spring back |
| Button hover | Scale to 1.02, subtle shadow |
| Card expand | Layout animation with spring |
| List reorder | FLIP animation (Framer Motion) |
| Log success | Checkmark + scale pulse |
| Error | Shake (0.3s, 10px horizontal) |
| Page enter | Fade + slide up (150ms) |
| Modal open | Fade backdrop + slide up content |

### Accessibility: Reduced Motion

All motion must respect `prefers-reduced-motion`.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

Replace animations with instant state changes or simple opacity crossfades.

### Performance Rules

1. Only animate `transform` and `opacity` (GPU-accelerated)
2. Never animate `width`, `height`, `margin`, `padding`
3. Use `will-change` sparingly, only on elements about to animate
4. Target 60fps; test on low-end devices

---

## Accessibility

### Core Requirements

| Requirement | Standard |
|-------------|----------|
| Color contrast | WCAG 2.1 AA (4.5:1 text, 3:1 UI) |
| Touch targets | 56 × 56dp minimum |
| Focus indicators | Visible on all interactive elements |
| Screen readers | All interactive elements labeled |
| Reduced motion | Respect `prefers-reduced-motion` |

### Context-Specific Accessibility

**Low Light (3am usage):**
- High contrast mode option
- No pure white (#FFFFFF)—use off-white (#FAF7F2)
- Auto dark mode by time/system

**One-Handed Use:**
- Bottom navigation
- Critical actions in thumb zone
- Swipe gestures for common actions

**Tired/Distracted Users:**
- Reversible actions (undo everywhere)
- Confirmation for destructive actions only
- Clear, concise language
- No time pressure

### Testing Checklist

- [ ] VoiceOver (iOS) full navigation
- [ ] TalkBack (Android) full navigation
- [ ] Keyboard-only navigation (desktop)
- [ ] Color blindness simulation (all 3 types)
- [ ] 200% zoom legibility
- [ ] Low-light readability test
- [ ] Sunlight glare readability test

---

## Brand Voice

### Tone Attributes

| Attribute | Description |
|-----------|-------------|
| **Supportive** | "You're doing great. Here's what comes next." |
| **Practical** | Focus on actionable guidance, not theory |
| **Calm** | Never urgent or stressful in tone |
| **Honest** | Acknowledge hard moments without toxic positivity |
| **Inclusive** | All caregivers, all families, all parenting styles |

### Writing Guidelines

**Do:**
- Use "you" and "your baby" (personal)
- Keep sentences short
- Lead with the action ("Tap to log" not "You can tap to log")
- Acknowledge reality ("Sleep regressions are hard. Here's what helps.")

**Don't:**
- Use "mom" exclusively (use "parent," "caregiver," "you")
- Add unnecessary emoji
- Use medical jargon without explanation
- Make parents feel judged or inadequate

### Example Copy

| Screen | Bad | Good |
|--------|-----|------|
| Empty state | "No logs yet. Start logging!" | "Nothing logged today. That's okay." |
| Error | "Error!" | "Something went wrong. We saved your draft." |
| Success | "Great job, mama! 🎉" | "Logged." |
| Guidance | "You should..." | "Most parents find..." |

---

## Implementation Guidelines

### CSS Variables Setup

```css
:root {
  /* Colors */
  --coral-primary: #C67B5C;
  --coral-primary-light: #E8A48C;
  --coral-primary-dark: #A0522D;
  --coral-sage: #9CAF88;
  --coral-sage-muted: #B5C4A8;
  --coral-sand: #E8DFD4;
  --coral-cream: #FAF7F2;
  --coral-mushroom: #C9C0B5;
  --coral-charcoal: #3D3D3B;
  --coral-charcoal-soft: #5A5A58;
  
  /* Semantic */
  --coral-success: #6B8E6B;
  --coral-warning: #D4A556;
  --coral-error: #C97B7B;
  --coral-info: #7B9CAF;
  
  /* Surfaces */
  --surface-primary: #FAF7F2;
  --surface-elevated: #FFFFFF;
  --surface-raised: #FFFFFF;
  
  /* Text */
  --text-primary: #3D3D3B;
  --text-secondary: #5A5A58;
  
  /* Spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-8: 48px;
  --space-12: 64px;
  
  /* Typography */
  --text-xs: 12px;
  --text-sm: 14px;
  --text-base: 16px;
  --text-md: 18px;
  --text-lg: 20px;
  --text-xl: 24px;
  --text-2xl: 32px;
  --text-3xl: 40px;
  
  /* Radius */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  
  /* Motion */
  --motion-instant: 100ms;
  --motion-fast: 150ms;
  --motion-normal: 250ms;
  --motion-slow: 400ms;
  
  /* Shadows */
  --shadow-sm: 0 2px 4px rgba(0, 0, 0, 0.04);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.06);
  --shadow-lg: 0 8px 24px rgba(0, 0, 0, 0.08);
}

/* Dark mode */
@media (prefers-color-scheme: dark) {
  :root {
    --surface-primary: #1A1A18;
    --surface-elevated: #252523;
    --surface-raised: #2E2E2B;
    --text-primary: #F5F2ED;
    --text-secondary: #A8A5A0;
  }
}
```

### Font Loading

```html
<link rel="preconnect" href="https://fonts.googleapis.com" crossorigin>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link
  href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,400;1,6..72,500&display=swap"
  rel="stylesheet"
>
```

Also loaded via `@import` in `src/styles/global.css`.
### Animation Library

Recommended: Framer Motion (React)

```bash
npm install framer-motion
```

```jsx
import { motion, AnimatePresence } from 'framer-motion';

// Card with spring animation
<motion.div
  layout
  transition={{ type: "spring", stiffness: 300, damping: 30 }}
>
  {/* content */}
</motion.div>
```

### Responsive Breakpoints

| Breakpoint | Width | Usage |
|------------|-------|-------|
| Mobile | < 640px | Single column, bottom nav |
| Tablet | 640–1024px | 2 columns, adapt nav |
| Desktop | > 1024px | 3+ columns, top nav |

```css
/* Mobile-first approach */
.container { }

@media (min-width: 640px) {
  .container { /* tablet */ }
}

@media (min-width: 1024px) {
  .container { /* desktop */ }
}
```

### Testing Checklist

Before shipping any UI change:

- [ ] Mobile: 375px (iPhone SE)
- [ ] Mobile: 390px (iPhone 14)
- [ ] Tablet: 768px
- [ ] Desktop: 1280px
- [ ] Light mode (only shipped theme)
- [ ] Reduced motion preference
- [ ] Screen reader navigation
- [ ] Touch targets ≥ 56dp

---

## Header, Community tabs and recipe buttons (2026-12-16)

- **Signed in:** WhatsApp and Cart are two round 40px clay buttons in the header on every page, phone and desktop. WhatsApp opens a sheet: four ready-made messages (an order, a gift box, the Album, something else) that fill an editable box, then "Open in WhatsApp". Cart opens gifts.yarntrails.com. On a phone the baby switcher shrinks to its picture so everything fits at 390px.
- **Community tabs** no longer jump to the top. The page stays put; if the tab bar had scrolled away, it comes back just under the header with the new tab's content below it. Opening and closing a recipe or tip keeps the place too.
- **Recipe swipe deck:** three centred buttons: Skip, a round "Full recipe" in the middle, Save.

## Account menu, sign-out and the first paint (2026-12-18)

- **Account menu.** Signed in, the account button opens one menu on phone (the initial disc) and on desktop (the name with a caret): the name and email, Profile & account, Plus, and a red **Sign out**. One tap signs out; nothing is lost because everything is saved to the account. Account → Sign out at the foot of the page still works, with its confirm. Code: `src/components/AccountMenu.jsx`.
- **Sign-out wipes this browser's copy of the account** (children, ticks, vaccines, firsts, story choices; list in `src/utils/signOutCleanup.js`), then reloads on Today. Before this the last child's name and birth date stayed on the signed-out page. Device choices (cookie consent, install prompt, shopping range, the journey) stay. `main.jsx` clears again on the next load in case an open page wrote its copy back.
- **First paint.** Each page's HTML carries its search copy (`#seo-prerender`). It used to show as plain unstyled text until the app's code arrived. Now `index.html` paints a soft outline of the page instead (`#boot-shell`: the logo, header pills, a blush hero block, title lines, clay cards, the phone tab bar; it pulses gently, still under reduced motion). The search copy stays in the page but invisible; the home photo still shows at once and stays the largest paint. Without scripts, or if the app has not painted after 8 seconds, the copy shows as before. The outline is hidden as soon as React sets `data-ready` on `#root`.

## One header across the three Yarn Trails sites (2026-12-18)

yarntrails.com, book.yarntrails.com (the Album) and gifts.yarntrails.com share one header frame, so the three read as one brand:

- **Left:** the Yarn Trails mark and "Yarn Trails" (on the Album and Gifts, their name in a small tag beside it), then a round caret that opens the **site menu**: Yarn Trails, Album, Gifts, each with one line, the current one ticked (`SiteSwitcher.jsx`; the list is `src/constants/sites.js`, kept word-for-word with `YARN_TRAILS_SITES` in the studio's `src/lib/sites.ts`).
- **Middle:** the page's own navigation or buttons.
- **Right, on every page, for visitors and parents:** WhatsApp, then Cart with its count, then the account (`HeaderQuickActions.jsx`).
- **WhatsApp** opens a sheet of four ready-made, editable messages (`utils/whatsappMessage.js`). Which one is picked first depends on where it was opened: on yarntrails.com the order question, on Album pages (`/baby/book…`) the Album one; on the gift shop the gift box; in the studio the Album; on checkout and order pages the order, with its number. The words are the same on all three sites.
- **Cart** is the one cart the gift shop keeps. `vercel.json` sends `/api/cart` to the studio's Worker, so yarntrails.com reads the same `yt_cart` cookie (or the account) and shows the count (`utils/sharedCart.js`, read only). Tapping Cart opens `gifts.yarntrails.com/?cart=open`, which opens the cart drawer there.
- On a phone the logo keeps only its mark; the baby switcher shows only the baby's picture.

## Shipped vs planned

| Item | Status |
|------|--------|
| Light Wool & Trail palette | Shipped — `global.css` |
| Manrope body typography | Shipped |
| Newsreader display serif | Shipped |
| Phosphor Light icons | Shipped — `Icon.jsx`, `phosphorIconMap.js` |
| Soothing UI sounds (WAV) | Shipped — `public/sounds/`, always on |
| PageHero + editorial images | Shipped — `PageHero.jsx`, `public/images/heroes/` |
| Journey-ordered nav (6 desktop / 5 mobile) | Shipped |
| Today home dashboard | Shipped |
| Premium scaffold | Shipped — local trial |
| Yarn Trails SVG logo (`CoralLogo`) | Shipped |
| Minimal card border (`.card-accent-top`) | Shipped |
| Full 1px border, no top accent bar | Shipped |
| Detail modal (scroll, safe area) | Shipped |
| Dark mode | Deferred |
| Framer Motion | Not required; CSS transitions only |

---

## Resources

### Fonts
- [Newsreader (Google Fonts)](https://fonts.google.com/specimen/Newsreader)
- [Manrope (Google Fonts)](https://fonts.google.com/specimen/Manrope)

### Icons
- [Lucide Icons](https://lucide.dev/)

### Animation
- [Framer Motion](https://www.framer.com/motion/)
- [Auto Animate](https://auto-animate.formkit.com/)

### Research Sources
- CubTrack UX Case Study (OakFox)
- Huckleberry App Patterns
- Kiddie Academy 2026 Parent Survey
- Color Trends 2026 (ColorArchive)
- Font Trends 2026 (Made Good Designs)

---

*Document Version: 1.0*  
*Last Updated: May 2026*  
*Maintainer: Design Team*
