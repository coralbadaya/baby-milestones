# Brand Assets Skill

Use when changing the Yarn Trails logo, favicon, app icons, OG image, colors, or SEO/PWA metadata.

## Triggers

- Update or redraw the logo / mark
- Regenerate favicons or app icons
- Change brand colors
- Fix SEO, OG image, manifest, robots, or sitemap

## Before you start

Read `docs/brand-identity.md` (logo, palette, asset list, SEO files).

## Logo workflow

1. The master is `public/brand/yarntrails-mark.svg` (viewBox 0 0 64 64): one plum loop (`#2D1F4E`) and three dots (gold `#E5A93B`, gold, heart `#FF6F4F`).
2. Mirror that geometry into `src/components/CoralLogo.jsx` (`CoralMark`). Keep the wordmark as live text.
3. Favicons and app icons are the hand-tuned files in `public/` (`favicon.svg`, `favicon-16.svg` for 16px, `icon-maskable.svg`). Replace those files. Do not redraw them from the 64px mark.
4. Inspect the header at 27px mark height before committing.

## Refresh the share image

```bash
npm run generate:brand
```

Refreshes `og-default.png` and the cream watermark JPG only. Script: `scripts/generate-brand-assets.mjs`.

## Colors

Edit tokens in `src/styles/global.css` `:root`. Wool & Trail anchors: `--brand-trail` / `--coral-primary` (`#3F5E52`), `--brand-gold` (`#C4A35A`), `--cream` mist (`#F3F5F2`), `--brand-ink`. Keep WCAG AA contrast. See `docs/yarntrails-retheme-plan.md`.

## Typography

- Display: Newsreader (`--font-display`)
- Body: Manrope (`--font-body`)


## SEO / PWA checklist

- Keyword pillars and phrase matrix: `docs/seo-keywords.md` + `npm run generate:seo-keywords` — see [seo-keywords/SKILL.md](../seo-keywords/SKILL.md)
- `index.html`: title, description, canonical, OG/Twitter, theme-color, JSON-LD
- `public/manifest.webmanifest`: name, icons, theme_color
- `public/robots.txt` + `public/sitemap.xml`
- Live domain: `https://yarntrails.com` (`SITE_URL` in `brand.js`)
- After changes, validate with a Lighthouse SEO/PWA run

## Rules

- AI generates concepts only (raster); production logo is hand-built SVG.
- Never ship a logo that isn't legible at 16px.
- Keep one master SVG → all sizes via the generator (single source of truth).
