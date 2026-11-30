#!/usr/bin/env node
/**
 * Brand extras from the Milestone Trail mark.
 * Favicons and app icons are the hand-tuned drop-in set in public/
 * (favicon.svg, favicon-16.svg, icon-maskable.svg). This script does not
 * redraw them. It refreshes the share image and the cream watermark JPG.
 *
 * Run: npm run generate:brand
 */
import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PUBLIC = join(ROOT, 'public');
const MARK = join(PUBLIC, 'brand/yarntrails-mark.svg');

// Daybreak palette — keep in step with :root in src/styles/global.css.
const PAPER = '#FBF8F4';
const INK = '#1F1836';
const CORAL_DEEP = '#C9432A';
const GOLD = '#E5A93B';
const MUTED = '#6E6883';
const markSvg = readFileSync(MARK);

function ogFrameSvg() {
  return Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${PAPER}"/>
  <rect x="40" y="40" width="1120" height="550" rx="28" fill="none" stroke="${GOLD}" stroke-width="2" opacity="0.5"/>
  <text x="600" y="470" text-anchor="middle" font-family="'Bricolage Grotesque', Manrope, 'Helvetica Neue', Helvetica, Arial, sans-serif" font-size="68" font-weight="700" letter-spacing="-2">
    <tspan fill="${INK}">Yarn</tspan>
    <tspan fill="${CORAL_DEEP}"> Trails</tspan>
  </text>
  <text x="600" y="520" text-anchor="middle" font-family="Manrope, Helvetica, Arial, sans-serif" font-size="22" fill="${MUTED}">The art of early motherhood</text>
</svg>`);
}

async function main() {
  mkdirSync(PUBLIC, { recursive: true });

  // OG / social image — master mark composited onto the framed wordmark
  const ogMark = await sharp(markSvg, { density: 512 })
    .resize(240, 240, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  writeFileSync(
    join(PUBLIC, 'og-default.png'),
    await sharp(ogFrameSvg())
      .composite([{ input: ogMark, top: 118, left: 480 }])
      .png()
      .toBuffer()
  );

  // Editorial watermark placeholder (4:3 DIY cards, heroes, recipes)
  const watermarkSvg = readFileSync(join(PUBLIC, 'brand/yarntrails-watermark.svg'));
  mkdirSync(join(PUBLIC, 'images/placeholders'), { recursive: true });
  writeFileSync(
    join(PUBLIC, 'images/placeholders/yarntrails-watermark.jpg'),
    await sharp(watermarkSvg, { density: 144 }).jpeg({ quality: 88, mozjpeg: true }).toBuffer()
  );

  console.log('Share image and watermark refreshed in public/.');
  console.log('  og-default.png');
  console.log('  images/placeholders/yarntrails-watermark.jpg');
  console.log('Favicons and app icons are the checked-in Milestone Trail set.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
