/**
 * After the build: apply vercel.json's routing to dist/ the way Vercel does
 * (redirects, then files, then rewrites, then 404.html) and fail if
 *   - a sitemap URL or a real app route would not load, or
 *   - a made-up URL would answer 200 (a "soft 404").
 *
 * Run via npm run build (after prerender). Plan item P0-3.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const config = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));

/** Vercel source pattern → RegExp: ":name(a|b)", ":name*", ":name". */
function toRegExp(source) {
  const names = [];
  const body = source.replace(/:([a-zA-Z]+)(\([^)]*\))?(\*)?/g, (_, name, group, star) => {
    names.push(name);
    if (group) return group;
    return star ? '(.*)' : '([^/]+)';
  });
  return { re: new RegExp(`^${body}$`), names };
}

function fill(destination, names, match) {
  return names.reduce((out, name, i) => out.replace(`:${name}`, match[i + 1]), destination);
}

function fileFor(path) {
  const clean = path.replace(/\/$/, '') || '/';
  const direct = join(dist, clean);
  if (clean !== '/' && existsSync(direct) && statSync(direct).isFile()) return clean;
  const index = join(dist, clean, 'index.html');
  if (existsSync(index)) return join(clean, 'index.html');
  return null;
}

/** @returns {{ status: number, served?: string, location?: string }} */
export function resolve(path) {
  for (const rule of config.redirects || []) {
    if (rule.has) continue; // host-specific (www → apex)
    const { re, names } = toRegExp(rule.source);
    const m = path.match(re);
    if (m) return { status: rule.permanent ? 308 : 307, location: fill(rule.destination, names, m) };
  }
  if (path.startsWith('/api/')) return { status: 200, served: 'function' };
  const file = fileFor(path);
  if (file) return { status: 200, served: file };
  for (const rule of config.rewrites || []) {
    const { re, names } = toRegExp(rule.source);
    const m = path.match(re);
    if (m) {
      const target = fill(rule.destination, names, m);
      return existsSync(join(dist, target))
        ? { status: 200, served: target }
        : { status: 500, served: `${target} (missing)` };
    }
  }
  return existsSync(join(dist, '404.html')) ? { status: 404, served: '/404.html' } : { status: 404 };
}

const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
const sitemapPaths = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1] || '/');

const mustLoad = [
  ...sitemapPaths,
  '/login', '/forgot-password', '/reset-password', '/signup', '/account', '/verify-email', '/admin', '/admin/insights', '/admin/shop',
  '/admin/users/123', '/admin/diy/abc', '/admin/community/posts/xyz',
  '/baby/book', '/baby/book/home', '/baby/book/family', '/book/voice-invite/tok123',
  '/story/preview/tok123', '/community/feed', '/community/create', '/community/feed/first-smile',
  '/community/recipes/42', '/community/tips/7', '/month/1', '/month/36', '/newsletter/unsubscribe',
  '/tools/milestone-cards', '/sitemap.xml', '/robots.txt', '/manifest.webmanifest',
];
const mustRedirect = [
  ['/community', '/community/feed'],
  ['/guides/baby-memory-book-alternatives', '/guides/baby-memory-album-alternatives'],
  ['/guides/best-baby-book-apps-2026', '/guides/best-baby-album-apps'],
  ['/guides/best-baby-album-apps-2026', '/guides/best-baby-album-apps'],
  ['/guides/digital-baby-book-guide', '/guides/digital-baby-album-guide'],
];
const must404 = [
  '/milestones-typo', '/start-nope', '/book', '/month/0', '/month/37', '/month/abc',
  '/guides/not-a-real-guide', '/baby/book/nope', '/community/nope', '/community/feed/a/b',
  '/admin-x', '/wp-login.php', '/random/deep/path',
];

const failures = [];
for (const path of mustLoad) {
  const r = resolve(path);
  if (r.status !== 200) failures.push(`expected 200, got ${r.status}: ${path} ${r.served || ''}`);
}
for (const [path, to] of mustRedirect) {
  const r = resolve(path);
  if (r.status < 300 || r.status >= 400 || r.location !== to) failures.push(`expected redirect to ${to}: ${path} → ${r.status} ${r.location || ''}`);
}
for (const path of must404) {
  const r = resolve(path);
  if (r.status !== 404) failures.push(`expected 404, got ${r.status}: ${path} (${r.served || ''})`);
}
const notFound = existsSync(join(dist, '404.html')) ? readFileSync(join(dist, '404.html'), 'utf8') : '';
if (!/name="robots" content="[^"]*noindex/.test(notFound)) failures.push('dist/404.html is missing or not noindex');

if (failures.length) {
  console.error(`Routing check failed (${failures.length}):\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log(`Routing check passed: ${mustLoad.length} load, ${mustRedirect.length} redirect, ${must404.length} answer 404.`);
