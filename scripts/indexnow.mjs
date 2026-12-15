#!/usr/bin/env node
/**
 * Tells Bing (and the other IndexNow search engines) which pages exist or have
 * changed, so they are fetched within minutes, not whenever a crawler next
 * comes by. ChatGPT search and Copilot draw on Bing's index.
 *
 * Run by hand after a production deploy:
 *
 *   node scripts/indexnow.mjs                 # all three sites
 *   node scripts/indexnow.mjs https://yarntrails.com
 *   node scripts/indexnow.mjs --dry           # print what would be sent
 *
 * Each site's live sitemap is read, so only pages that are really published
 * are submitted. The key is not a secret: IndexNow proves ownership by finding
 * the same key in a file at the site's root (public/<key>.txt here, and the
 * same file in the book studio's repo for its two addresses).
 */
const KEY = '31e2d9743bff2a4debf611313e746b06';
const SITES = ['https://yarntrails.com', 'https://book.yarntrails.com', 'https://gifts.yarntrails.com'];
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const sites = args.filter((arg) => arg.startsWith('https://')).map((site) => site.replace(/\/+$/, ''));

/** Page addresses in a sitemap, kept only if they belong to that site. */
export function sitemapUrls(xml, origin) {
  return [...String(xml).matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => match[1].trim().replace(/&amp;/g, '&'))
    .filter((url) => url === origin || url.startsWith(`${origin}/`));
}

async function submit(origin) {
  const keyLocation = `${origin}/${KEY}.txt`;
  const keyFile = await fetch(keyLocation);
  if (!keyFile.ok || (await keyFile.text()).trim() !== KEY) {
    console.log(`✗ ${origin}: key file not found at ${keyLocation} (deploy it first)`);
    return false;
  }
  const sitemap = await fetch(`${origin}/sitemap.xml`);
  if (!sitemap.ok) {
    console.log(`✗ ${origin}: sitemap answered ${sitemap.status}`);
    return false;
  }
  const urlList = sitemapUrls(await sitemap.text(), origin);
  if (!urlList.length) {
    console.log(`✗ ${origin}: no pages in the sitemap`);
    return false;
  }
  if (dry) {
    console.log(`${origin}: would send ${urlList.length} pages`);
    return true;
  }
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(origin).host, key: KEY, keyLocation, urlList }),
  });
  // 200 and 202 both mean the list was taken; 202 means the key is still being checked.
  const ok = response.status === 200 || response.status === 202;
  console.log(`${ok ? '✓' : '✗'} ${origin}: ${urlList.length} pages, answered ${response.status}`);
  return ok;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const results = [];
  for (const origin of sites.length ? sites : SITES) results.push(await submit(origin).catch((error) => (console.log(`✗ ${origin}: ${error.message}`), false)));
  process.exit(results.every(Boolean) ? 0 : 1);
}
