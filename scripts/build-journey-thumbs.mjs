#!/usr/bin/env node
/**
 * Small WebP copies of the first-year month pictures, for the baby book.
 * The book shows them as samples until a parent adds their own photo, so
 * they must be light: a 320px tile and a 640px cover per month.
 *
 * Run after changing public/images/journey/month-01…12.jpg:
 *   node scripts/build-journey-thumbs.mjs
 */
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fromDir = path.join(root, 'public/images/journey');
const toDir = path.join(fromDir, 'book');

const SIZES = [
  { width: 320, quality: 62 },
  { width: 640, quality: 68 },
];

await mkdir(toDir, { recursive: true });

let total = 0;
for (let month = 1; month <= 12; month += 1) {
  const name = `month-${String(month).padStart(2, '0')}`;
  for (const { width, quality } of SIZES) {
    const out = path.join(toDir, `${name}-${width}.webp`);
    await sharp(path.join(fromDir, `${name}.jpg`))
      .resize({ width, height: Math.round((width * 3) / 4), fit: 'cover' })
      .webp({ quality, effort: 6 })
      .toFile(out);
    const { size } = await stat(out);
    total += size;
    console.log(`${path.relative(root, out)}  ${(size / 1024).toFixed(1)} KB`);
  }
}
console.log(`24 files, ${(total / 1024).toFixed(0)} KB in all`);
