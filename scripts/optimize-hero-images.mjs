/**
 * Hero photos: AVIF and WebP at 640, 1024 and 1536 px, plus a recompressed JPEG
 * under the original name (the fallback for old browsers and anything that
 * still links the .jpg). Run after adding or replacing a hero:
 *   node scripts/optimize-hero-images.mjs
 * Plan item P1-1. Originals stay in git history.
 */
import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images', 'heroes');
export const HERO_WIDTHS = [640, 1024, 1536];

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

for (const file of readdirSync(dir).filter((f) => /^[a-z-]+\.jpg$/.test(f))) {
  const name = file.replace(/\.jpg$/, '');
  const source = readFileSync(join(dir, file));
  const before = statSync(join(dir, file)).size;
  const out = [];
  for (const width of HERO_WIDTHS) {
    const resized = sharp(source).resize({ width, withoutEnlargement: true });
    const avif = await resized.clone().avif({ quality: 50, effort: 6 }).toBuffer();
    const webp = await resized.clone().webp({ quality: 72 }).toBuffer();
    writeFileSync(join(dir, `${name}-${width}.avif`), avif);
    writeFileSync(join(dir, `${name}-${width}.webp`), webp);
    out.push(`${width}w avif ${kb(avif.length)} webp ${kb(webp.length)}`);
  }
  const jpg = await sharp(source).resize({ width: 1536, withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
  if (jpg.length < before) writeFileSync(join(dir, file), jpg);
  console.log(`${name}: jpg ${kb(before)} → ${kb(Math.min(jpg.length, before))} | ${out.join(' | ')}`);
}
