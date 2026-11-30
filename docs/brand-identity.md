# Brand Identity — Yarn Trails

> **Yarn Trails** — *The art of early motherhood.*
> Quiet-luxury identity for affluent new mothers in tier-1 cities.

---

## Name & tagline

| Element | Value |
|---------|-------|
| Name | **Yarn Trails** |
| Tagline | The art of early motherhood |
| Short tagline | early motherhood |
| Source of truth | `src/constants/brand.js` |

---

## Logo

**Mark (Concept A, Milestone Trail):** One plum yarn thread loops once, then runs on as a trail and breaks into three dots that grow: yarn gold, yarn gold, heart coral.

| Asset | Path | Use |
|-------|------|-----|
| Master mark (SVG) | `public/brand/yarntrails-mark.svg` | Header mark. Also `-on-dark` and `-mono` |
| Header lockup | `public/brand/yarntrails-lockup-header.svg` | Outlined lockup, render at 27px tall. Site header keeps the mark in `CoralLogo` and the wordmark as live text |
| Lockup (SVG) | `public/brand/yarntrails-logo.svg` | Mark + wordmark + tagline |
| Watermark SVG | `public/brand/yarntrails-watermark.svg` | Cream lockup source for editorial placeholder JPG |
| React | `src/components/CoralLogo.jsx` | In-app header/footer (component name legacy) |
| favicon.svg | `public/favicon.svg` | Browser tab, cream thread on a plum tile. `favicon-16.svg` is the heavier 16px drawing |

**Wordmark:** Bricolage Grotesque, weight 700, letter-spacing −0.02em. **Yarn** in ink, **Trails** in coral deep. Tagline: *The art of early motherhood* (Manrope 500). The header uses the live wordmark with no tagline.

### Clear space & sizing
- Keep clear space at least the width of the largest milestone dot around the mark.
- Minimum mark size: 24px (favicon uses 16–48px PNGs).
- Never recolor the mark outside brand palette; never add shadows/3D.

---

## Color palette (Daybreak)

| Token | Hex | Use |
|-------|-----|-----|
| `--brand-trail` / `--coral-primary` | `#2D1F4E` | Primary CTAs, logo yarn, active nav |
| `--coral-primary-dark` | `#1A1432` | Hover |
| `--coral-primary-light` | `#E9E4F3` | Tints, active pills |
| `--brand-heart` | `#FF6F4F` | Logo heart thread, progress, highlights |
| `--brand-heart-deep` | `#C9432A` | **Trails** wordmark, coral as text |
| `--brand-gold` / `--brand-yarn` | `#E5A93B` | Plus, dividers |
| `--gold-dark` | `#8F6200` | Gold as text |
| `--cream` | `#FBF8F4` | Page background (warm paper) |
| `--cream-dark` | `#F3EDE5` | Fills |
| `--sand` | `#F7F2EB` | Subtle surfaces |
| `--brand-ink` / `--text-primary` | `#1F1836` | Headings, body |
| `--text-secondary` | `#4E4763` | Meta |

Full palette and category hues: [`design-system-2026.md`](design-system-2026.md#color-system).

**Typography:** Display **Bricolage Grotesque**; body/UI **Manrope**; **Newsreader** only as the baby book's story voice. Spec: [`design-system-2026.md`](design-system-2026.md#typography).

Source of truth: `src/styles/global.css` `:root`.

---

## In-house asset system

Favicons, the Apple touch icon, and the PWA icons are the hand-tuned Milestone Trail set. `npm run generate:brand` refreshes only the share image and the cream watermark. It does not redraw those icons.

| Output | Size | Use |
|--------|------|-----|
| `favicon.svg` | vector | Modern browsers |
| `favicon.ico` | 16/32/48 | Legacy browsers |
| `favicon-16/32/48.png` | 16/32/48 | Browser tabs |
| `apple-touch-icon.png` | 180 | iOS home screen |
| `icon-192.png` / `icon-512.png` | 192/512 | Android / PWA |
| `icon-maskable-512.png` | 512 (safe zone) | Android adaptive |
| `icon-store-1024.png` | 1024 | App Store / Play Store (future) |
| `og-default.png` | 1200×630 | Social sharing |

To produce native app icons later (iOS `.icns`, Android mipmaps), feed `icon-store-1024.png` into Xcode/Android Studio asset tooling.

---

## SEO infrastructure

| File | Purpose |
|------|---------|
| `index.html` | Title, description, canonical, OG/Twitter, theme-color, JSON-LD (Organization + WebSite + WebApplication) |
| `src/utils/pageMeta.js` | Per-route meta (title/description/OG) |
| `public/manifest.webmanifest` | PWA install metadata |
| `public/robots.txt` | Crawl directives + sitemap link |
| `public/sitemap.xml` | Route index for search engines |

**Live domain:** `https://yarntrails.com` (wired in `SITE_URL`, `index.html`, `robots.txt`, `sitemap.xml`). Point Namecheap DNS at Vercel (`A @ → 76.76.21.21`, `CNAME www → cname.vercel-dns.com`).

**SEO aliases:** `BRAND_NAME` = Yarn Trails · `BRAND_SLUG` = yarntrails · schema `alternateName` includes yarntrails, YarnTrails, yarntrails.com (see `navigation-seo.md`).

---

*Last updated: September 2026*
