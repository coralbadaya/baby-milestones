/**
 * Post-build SEO prerender for every indexable public route.
 * Copies dist/index.html with route-specific title, description, canonical,
 * robots, Open Graph, JSON-LD, and crawler-visible body copy.
 *
 * Run via npm run build (after vite build).
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homepageBodyHtml } from '../src/data/homepageCopy.js';
import { PRODUCT_PAGE_FAQS } from '../src/data/productPageFaqs.js';
import { hubSeoHeading, hubSeoIntroHtml } from '../src/data/hubSeoIntros.js';
import guides from '../src/data/guides.js';
import { PAGES, FAQS } from '../src/data/legalContent.js';
import milestones from '../src/data/milestones.js';
import { ROUTES } from '../src/routes.js';
import { applySeoToHtml, escapeHtml, withBingVerification } from '../src/seo/prerenderHtml.js';
import { monthPrerenderHtml } from '../src/seo/monthPrerender.js';
import { premiumBodyHtml } from '../src/seo/premiumPrerender.js';
import { PRICING_FAQS } from '../src/constants/premium.js';
import { getIndexableEntries, SPA_SHELL_PAGES } from '../src/seo/routes.js';
import { ROBOTS_NOINDEX } from '../src/seo/metadata.js';
import { buildCanonicalUrl } from '../src/seo/urls.js';
import {
  articleSchema,
  breadcrumbSchema,
  faqSchema,
  homepageGraph,
  organizationSchema,
  websiteSchema,
} from '../src/utils/structuredData.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dist = join(__dirname, '..', 'dist');
// Every page is made from this one, so a Bing ownership tag set in Vercel reaches all of them.
const indexHtml = withBingVerification(readFileSync(join(dist, 'index.html'), 'utf8'), process.env.BING_SITE_VERIFICATION);

// ---------------------------------------------------------------------------
// Preload each page's own code chunk (plan P1-1). Pages are lazy-loaded, so
// without a hint the browser only learns of a page's chunk after the main
// bundle has run. A <link rel="modulepreload"> lets both download together.
// ---------------------------------------------------------------------------
const manifestPath = join(dist, '.vite', 'manifest.json');
const viteManifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};

const PAGE_MODULES = [
  [/^\/month\/\d+$/, 'MonthDetail'],
  [/^\/guides$/, 'Guides'],
  [/^\/guides\/.+/, 'GuideArticle'],
  [/^\/baby$/, 'Baby'],
  [/^\/baby\/book/, 'BabyBook'],
  [/^\/mom-care$/, 'MomCare'],
  [/^\/essentials$/, 'Essentials'],
  [/^\/shopping$/, 'Shopping'],
  [/^\/travel$/, 'Travel'],
  [/^\/vaccination$/, 'Vaccination'],
  [/^\/progress$/, 'Dashboard'],
  [/^\/milestones$/, 'Milestones'],
  [/^\/sources$/, 'Sources'],
  [/^\/faq$/, 'Faq'],
  [/^\/pricing$/, 'Pricing'],
  [/^\/community\//, 'Community'],
  [/^\/(about|editorial-policy|medical-reviewers|privacy|terms|cookies|medical-disclaimer|accessibility)$/, 'StaticPage'],
  [/^\/contact$/, 'Contact'],
  [/^\/feedback$/, 'Feedback'],
  [/^\/login$/, 'Login'],
  [/^\/signup$/, 'SignUp'],
  [/^\/verify-email$/, 'VerifyEmail'],
  [/^\/account$/, 'Account'],
  [/^\/admin/, 'admin/AdminLayout'],
  [/^\/tools\/milestone-cards$/, 'MilestoneCardsTool'],
  [/^\/newsletter\/unsubscribe$/, 'NewsletterUnsubscribe'],
];

const entryKey = Object.keys(viteManifest).find((k) => viteManifest[k].isEntry);
const loadedByEntry = new Set();
(function walkEntry(k) {
  for (const i of viteManifest[k]?.imports || []) {
    if (!loadedByEntry.has(i)) { loadedByEntry.add(i); walkEntry(i); }
  }
}(entryKey));

/** The page's chunk plus the shared chunks it imports that the entry doesn't already load. */
function pageChunks(path) {
  const page = PAGE_MODULES.find(([re]) => re.test(path))?.[1];
  const key = page ? `src/pages/${page}.jsx` : null;
  if (!key || !viteManifest[key]) return [];
  const files = [];
  const seen = new Set();
  (function walk(k) {
    if (seen.has(k) || loadedByEntry.has(k) || k === entryKey) return;
    seen.add(k);
    if (viteManifest[k]?.file) files.push(viteManifest[k].file);
    for (const i of viteManifest[k]?.imports || []) walk(i);
  }(key));
  return files;
}

function withPagePreloads(html, path) {
  const files = pageChunks(path);
  if (!files.length) return html;
  const links = files.map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`).join('\n    ');
  return html.replace('</head>', `    ${links}\n  </head>`);
}

const STATIC_PAGE_BY_PATH = {
  [ROUTES.about]: PAGES.about,
  // The Contact page is a form; its words for a reader with no script are the stored ones, with the address.
  [ROUTES.contact]: PAGES.contact,
  [ROUTES.editorialPolicy]: PAGES.editorialPolicy,
  [ROUTES.reviewers]: PAGES.reviewers,
  [ROUTES.privacy]: PAGES.privacy,
  [ROUTES.terms]: PAGES.terms,
  [ROUTES.cookies]: PAGES.cookies,
  [ROUTES.medicalDisclaimer]: PAGES.medicalDisclaimer,
  [ROUTES.accessibility]: PAGES.accessibility,
};

function linkEmails(text) {
  return escapeHtml(text).replace(
    /([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi,
    (email) => `<a href="mailto:${email}">${email}</a>`,
  );
}

/** Guide text: emails become links, **bold** becomes <strong>. */
function richHtml(text) {
  return linkEmails(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

function blocksToHtml(blocks = []) {
  return blocks.map((block) => {
    const heading = block.heading ? `<h2>${escapeHtml(block.heading)}</h2>` : '';
    const chips = block.sources?.length
      ? `<ul>${block.sources.map((source) => `<li><a href="${escapeHtml(source.href || source.to)}">${escapeHtml(source.label)}</a></li>`).join('')}</ul>`
      : '';
    const table = block.table
      ? `<table><caption>${escapeHtml(block.table.caption)}</caption><thead><tr>${block.table.columns.map((c) => `<th scope="col">${escapeHtml(c)}</th>`).join('')}</tr></thead><tbody>${block.table.rows.map((row) => `<tr>${row.map((cell, j) => (j === 0 ? `<th scope="row">${richHtml(cell)}</th>` : `<td>${richHtml(cell)}</td>`)).join('')}</tr>`).join('')}</tbody></table>`
      : '';
    const paragraphs = (block.paragraphs || []).map((p) => `<p>${richHtml(p)}</p>`).join('');
    const list = block.list?.length
      ? `<ul>${block.list.map((item) => `<li>${richHtml(item)}</li>`).join('')}</ul>`
      : '';
    const facts = block.facts?.length
      ? `<dl>${block.facts.map(([label, value]) => `<dt>${escapeHtml(label)}</dt><dd>${Array.isArray(value)
        ? value.map((link) => `<a href="${escapeHtml(link.href)}">${escapeHtml(link.text)}</a>`).join(' · ')
        : escapeHtml(value)}</dd>`).join('')}</dl>`
      : '';
    return `${heading}${chips}${paragraphs}${table}${facts}${list}`;
  }).join('');
}

function guideQuickLinksHtml(guide) {
  /** @type {{ href: string, label: string }[]} */
  const items = [];
  if (guide.milestoneMonth) {
    items.push(
      { href: ROUTES.month(guide.milestoneMonth), label: `Month ${guide.milestoneMonth} tracker` },
      { href: ROUTES.vaccination, label: 'Vaccination schedule' },
      { href: ROUTES.momCare, label: 'Postpartum care' },
      { href: ROUTES.sources, label: 'Sources & citations' },
    );
  }
  for (const link of guide.productLinks || []) {
    items.push({ href: link.to, label: link.label });
  }
  const seen = new Set();
  const unique = items.filter((item) => {
    if (seen.has(item.href)) return false;
    seen.add(item.href);
    return true;
  });
  if (!unique.length) return '';
  const anchors = unique
    .map((item) => `<a href="${item.href}">${escapeHtml(item.label)}</a>`)
    .join(' · ');
  return `<p>${anchors}</p>`;
}

function faqListBodyHtml(faqs, heading = 'Common questions') {
  if (!faqs?.length) return '';
  const items = faqs
    .map((f) => `<section><h2>${escapeHtml(f.q)}</h2><p>${escapeHtml(f.a)}</p></section>`)
    .join('');
  return `<h2>${escapeHtml(heading)}</h2>${items}`;
}

function guideFaqBodyHtml(guide) {
  return faqListBodyHtml(guide.faqs);
}

function guideBodyHtml(guide) {
  return `<article>
    <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/guides">Guides</a></nav>
    <h1>${escapeHtml(guide.title)}</h1>
    <p>${escapeHtml(guide.intro || guide.description || '')}</p>
    ${guideQuickLinksHtml(guide)}
    ${blocksToHtml(guide.body)}
    ${guideFaqBodyHtml(guide)}
  </article>`;
}

function portraitHtml(portrait) {
  if (!portrait?.src) return '';
  return `<figure class="trust-portrait"><img src="${escapeHtml(portrait.src)}" alt="${escapeHtml(portrait.alt || 'Coral')}" width="220" height="275"></figure>`;
}

function offeringsHtml(offerings) {
  if (!offerings?.list?.length) return '';
  const items = offerings.list.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
  return `<section><h2>${escapeHtml(offerings.heading || '')}</h2><ul>${items}</ul></section>`;
}

function legalBodyHtml(page) {
  const related = page.related?.length
    ? `<p>${page.related.map((link) => `<a href="${link.to}">${escapeHtml(link.label)}</a>`).join(' · ')}</p>`
    : '';
  return `<article>
    <h1>${escapeHtml(page.title)}</h1>
    ${portraitHtml(page.portrait)}
    ${blocksToHtml(page.body)}
    ${offeringsHtml(page.offerings)}
    ${related}
  </article>`;
}

function faqBodyHtml() {
  const items = FAQS.map((f) => `<section><h2>${escapeHtml(f.q)}</h2><p>${escapeHtml(f.a)}</p></section>`).join('');
  return `<article><h1>Frequently Asked Questions</h1>${items}</article>`;
}

function monthBodyHtml(data) {
  return monthPrerenderHtml(data);
}

function pageGraph(extra) {
  return {
    '@context': 'https://schema.org',
    '@graph': [organizationSchema(), websiteSchema(), extra].filter(Boolean),
  };
}

const guidesBySlug = new Map(guides.map((g) => [g.slug, g]));
const milestonesByMonth = new Map(milestones.map((m) => [m.month, m]));
const entries = getIndexableEntries(guides, milestones);

let count = 0;
for (const entry of entries) {
  if (entry.path === '/') {
    const homeHtml = applySeoToHtml(indexHtml, {
      homepage: true,
      title: entry.title,
      description: entry.description,
      canonical: buildCanonicalUrl('/'),
      jsonLd: homepageGraph(),
      bodyHtml: homepageBodyHtml(),
    });
    writeFileSync(join(dist, 'index.html'), homeHtml);
    count += 1;
    continue;
  }

  const slug = entry.path.startsWith('/guides/') && entry.path !== '/guides'
    ? entry.path.slice('/guides/'.length)
    : null;
  const guide = slug ? guidesBySlug.get(slug) : null;
  const monthMatch = entry.path.match(/^\/month\/(\d+)$/);
  const monthData = monthMatch ? milestonesByMonth.get(Number(monthMatch[1])) : null;
  const legal = STATIC_PAGE_BY_PATH[entry.path];

  let jsonLd;
  const hubIntro = hubSeoIntroHtml(entry.path);
  const leadHtml = hubIntro || `<p>${escapeHtml(entry.description || '')}</p>`;
  const heading = hubSeoHeading(entry.path, entry.title || 'Yarn Trails');
  let bodyHtml = `<article><h1>${escapeHtml(heading)}</h1>${leadHtml}</article>`;

  if (guide) {
    jsonLd = pageGraph(articleSchema(guide, entry.path));
    jsonLd['@graph'].push(breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Guides', path: ROUTES.guides },
      { name: guide.title, path: entry.path },
    ]));
    if (guide.faqs?.length) {
      jsonLd['@graph'].push(faqSchema(guide.faqs));
    }
    bodyHtml = guideBodyHtml(guide);
  } else if (entry.path === ROUTES.faq) {
    jsonLd = pageGraph(faqSchema(FAQS));
    bodyHtml = faqBodyHtml();
  } else if (legal) {
    jsonLd = pageGraph(breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: legal.title, path: entry.path },
    ]));
    bodyHtml = legalBodyHtml(legal);
  } else if (monthData) {
    jsonLd = pageGraph(breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'My Baby', path: ROUTES.baby },
      { name: `Month ${monthData.month}`, path: entry.path },
    ]));
    bodyHtml = monthBodyHtml(monthData);
  } else if (entry.path === ROUTES.premium) {
    jsonLd = pageGraph(breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: entry.title || 'Yarn Trails', path: entry.path },
    ]));
    jsonLd['@graph'].push(faqSchema(PRICING_FAQS));
    // The page's own headline, then the plan comparison and the questions it shows.
    bodyHtml = premiumBodyHtml({ heading: 'Free to start. Plus when you want more.', lead: entry.description || '' })
      .replace('</article>', `${faqListBodyHtml(PRICING_FAQS, 'Questions about pricing')}</article>`);
  } else if (PRODUCT_PAGE_FAQS[entry.path]) {
    const productFaq = PRODUCT_PAGE_FAQS[entry.path];
    jsonLd = pageGraph(breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: entry.title || 'Yarn Trails', path: entry.path },
    ]));
    jsonLd['@graph'].push(faqSchema(productFaq.faqs));
    bodyHtml = `<article>
      <h1>${escapeHtml(heading)}</h1>
      ${leadHtml}
      ${faqListBodyHtml(productFaq.faqs, productFaq.title)}
    </article>`;
  } else {
    jsonLd = pageGraph(breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: entry.title || 'Yarn Trails', path: entry.path },
    ]));
  }

  const html = applySeoToHtml(indexHtml, {
    title: entry.title,
    description: entry.description,
    canonical: buildCanonicalUrl(entry.path),
    type: entry.type || 'website',
    homepage: Boolean(entry.homepage),
    jsonLd,
    bodyHtml,
  });

  const rel = entry.path.replace(/^\//, '');
  const outDir = join(dist, ...rel.split('/'));
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'index.html'), withPagePreloads(html, entry.path));
  count += 1;
}

const openingShell = '<div class="route-loading" role="status"><p class="route-loading__mark">Yarn Trails</p><p class="route-loading__text">Opening Yarn Trails…</p></div>';

for (const shell of SPA_SHELL_PAGES) {
  const html = applySeoToHtml(indexHtml, {
    title: shell.title,
    // A shell someone may share (the baby book) says what it is in a link preview.
    description: shell.description || 'Yarn Trails account and staff pages.',
    canonical: buildCanonicalUrl(shell.path),
    robots: ROBOTS_NOINDEX,
    bodyHtml: openingShell,
  });
  const rel = shell.path.replace(/^\//, '');
  const outDir = join(dist, ...rel.split('/'));
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'index.html'), withPagePreloads(html, shell.path));
  count += 1;
}

// Unknown URLs: Vercel serves dist/404.html with a real 404 status (vercel.json only
// rewrites known app routes). The app boots on it and shows its Not Found page.
writeFileSync(join(dist, '404.html'), applySeoToHtml(indexHtml, {
  title: 'Page not found',
  description: 'This page is not available on Yarn Trails.',
  canonical: buildCanonicalUrl('/'),
  robots: ROBOTS_NOINDEX,
  bodyHtml: '<article><h1>Page not found</h1><p>That address is not a page on Yarn Trails. <a href="/">Return home</a> or <a href="/guides">browse guides</a>.</p></article>',
}));

// Private links with a token (voice invites, story previews): served by a rewrite, never indexed.
writeFileSync(join(dist, 'app-shell.html'), applySeoToHtml(indexHtml, {
  title: 'Yarn Trails',
  description: 'Opening Yarn Trails.',
  canonical: buildCanonicalUrl('/'),
  robots: ROBOTS_NOINDEX,
  bodyHtml: openingShell,
}));

// The manifest was only needed here; don't publish it.
rmSync(join(dist, '.vite'), { recursive: true, force: true });

console.log(`Prerendered ${count} SEO pages in dist/ (plus 404.html and app-shell.html)`);
