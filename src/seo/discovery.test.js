import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ALBUM_NAME,
  ALBUM_SITE_URL,
  BRAND_DESCRIPTION,
  CONTACT_EMAIL,
  CONTACT_PHONE,
  CONTACT_PHONE_DISPLAY,
  FOUNDER_NAME,
  GIFTS_SITE_URL,
  X_HANDLE,
} from '../constants/brand.js';
import { ENTITLEMENT_LIMITS, PLAN_LIMIT_ROWS } from '../constants/premium.js';
import guides from '../data/guides.js';
import { homepageBodyHtml, HOMEPAGE_COPY } from '../data/homepageCopy.js';
import { hubSeoHeading, hubSeoIntroHtml } from '../data/hubSeoIntros.js';
import { FAQS, PAGES } from '../data/legalContent.js';
import milestones from '../data/milestones.js';
import { getProductPageFaqs } from '../data/productPageFaqs.js';
import { FOOTER_SECTIONS, ROUTES } from '../routes.js';
import { liveSocialUrls, organizationSchema, websiteSchema } from '../utils/structuredData.js';
import { sitemapUrls } from '../../scripts/indexnow.mjs';
import { buildLlmsTxt } from './llms.js';
import { premiumBodyHtml } from './premiumPrerender.js';
import { withBingVerification } from './prerenderHtml.js';
import { AI_CRAWLERS, buildRobotsTxt } from './robots.js';
import { getIndexableEntries, getStaticMeta } from './routes.js';

/**
 * Being found: by search engines, and by assistants (ChatGPT, Perplexity,
 * Claude) that answer from what search engines hold. The name "Yarn Trails"
 * reads as a knitting shop, so every place a machine reads says what it is.
 */

describe('what Yarn Trails is, for a machine reading it', () => {
  it('describes the organisation and names its two other sites', () => {
    const org = organizationSchema();
    expect(org.description).toBe(BRAND_DESCRIPTION);
    expect(org.description).toMatch(/parents in India/);
    expect(org.areaServed).toBe('IN');
    const parts = websiteSchema().hasPart.map((part) => part.url);
    expect(parts).toEqual([`${ALBUM_SITE_URL}/`, `${GIFTS_SITE_URL}/`]);
  });

  it('says who founded it and how to reach us, in the data and in words on the page', () => {
    const org = organizationSchema();
    expect(org.founder).toEqual({ '@type': 'Person', name: FOUNDER_NAME, url: 'https://yarntrails.com/about' });
    expect(org.email).toBe(CONTACT_EMAIL);
    expect(org.contactPoint.email).toBe(CONTACT_EMAIL);
    expect(FOUNDER_NAME).toBe('Coral Badaya');
    expect(org.telephone).toBe(CONTACT_PHONE);
    expect(org.contactPoint.telephone).toBe(CONTACT_PHONE);
    // The country, and nothing finer: no street address or company number is published.
    expect(org.address).toEqual({ '@type': 'PostalAddress', addressCountry: 'IN' });
    expect(org).not.toHaveProperty('legalName');
    expect(org).not.toHaveProperty('taxID');

    const home = homepageBodyHtml().replace(/<[^>]+>/g, ' ');
    expect(home).toContain(`founded by ${FOUNDER_NAME}`);
    expect(home).toContain(CONTACT_EMAIL);
    expect(home).toContain(CONTACT_PHONE_DISPLAY);
    expect(home).toContain('run from India');
    expect(HOMEPAGE_COPY.links.map((link) => link.to)).toEqual(expect.arrayContaining([ROUTES.about, ROUTES.contact]));

    const glance = PAGES.about.body.find((block) => /at a glance/.test(block.heading || ''));
    const fact = Object.fromEntries(glance.facts);
    expect(fact['Founded by']).toBe(FOUNDER_NAME);
    expect(fact['Run from']).toBe('India');
    expect(fact.Contact.map((link) => link.href)).toEqual([`mailto:${CONTACT_EMAIL}`, `tel:${CONTACT_PHONE}`, 'https://wa.me/916377277320']);
    expect(fact['What it costs']).toContain('₹399 a month');
    expect(fact.Elsewhere.map((link) => link.href)).toEqual(liveSocialUrls());

    const asked = FAQS.map((faq) => faq.q);
    expect(asked).toEqual(expect.arrayContaining(['Who runs Yarn Trails?', 'How do I contact Yarn Trails?']));

    const llms = buildLlmsTxt([]);
    expect(llms).toContain('## Who runs it and how to reach us');
    expect(llms).toContain(CONTACT_EMAIL);
    expect(llms).toContain(CONTACT_PHONE_DISPLAY);
    expect(llms).toContain('https://www.youtube.com/@yarntrailshq');
  });

  it('claims a social profile only once it is a real address', () => {
    expect(liveSocialUrls([{ url: '#' }, { url: '' }, { url: 'https://www.instagram.com/yarntrails' }])).toEqual(['https://www.instagram.com/yarntrails']);
    // The profiles that exist are named; the one that does not yet (TikTok) is left out.
    expect(organizationSchema().sameAs).toEqual(['https://www.instagram.com/yarntrailshq/', 'https://www.pinterest.com/yarntrailshq/', 'https://www.youtube.com/@yarntrailshq']);
    // The full name is on the two pages a person checks: About and Contact.
    expect(PAGES.about.intro).toMatch(/^Coral Badaya left/);
    expect(PAGES.contact.body.map((block) => block.paragraphs.join(' ')).join(' ')).toContain('founded by Coral Badaya and is run from India');
  });

  it('never names the bare handle, which belongs to other people on social sites', () => {
    for (const url of liveSocialUrls()) expect(url).not.toMatch(/\/@?yarntrails\/?$/);
    const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    expect(page).not.toContain('@yarntrails"');
    // No account on X yet, so no page names one.
    expect(X_HANDLE).toBe('');
    expect(page).not.toContain('twitter:site');
  });

  it('answers the knitting question, and says what the Album and the gift boxes are', () => {
    const asked = (pattern) => FAQS.find((item) => pattern.test(item.q));
    expect(asked(/knitting or yarn shop/).a).toContain(BRAND_DESCRIPTION);
    expect(asked(new RegExp(`What is ${ALBUM_NAME}`)).a).toMatch(/book\.yarntrails\.com/);
    expect(asked(/gift boxes/).a).toMatch(/gifts\.yarntrails\.com/);
  });
});

describe('robots.txt for assistants', () => {
  const txt = buildRobotsTxt();

  it('names the crawlers that feed ChatGPT, Perplexity, Claude and Gemini, and allows them', () => {
    for (const agent of ['OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'PerplexityBot', 'ClaudeBot', 'Google-Extended']) {
      expect(AI_CRAWLERS).toContain(agent);
      expect(txt).toContain(`User-agent: ${agent}\n`);
    }
  });

  it('gives them the same private paths as everyone else', () => {
    // A crawler that finds its own name follows only that group.
    const group = txt.slice(txt.indexOf('User-agent: OAI-SearchBot'));
    expect(group).toContain('Allow: /');
    for (const path of ['/admin', '/account', '/api/', '/login']) expect(group).toContain(`Disallow: ${path}\n`);
    expect(group).not.toMatch(/^Disallow: \/$/m);
  });
});

describe('llms.txt', () => {
  const entries = getIndexableEntries(guides, milestones);
  const txt = buildLlmsTxt(entries);

  it('opens with what the site is and is not', () => {
    expect(txt.startsWith('# Yarn Trails\n\n> ')).toBe(true);
    expect(txt).toContain(BRAND_DESCRIPTION);
    expect(txt).toContain('not a knitting or yarn site');
    expect(txt).toContain('not medical advice');
  });

  it('links the three sites, the main pages and every guide', () => {
    expect(txt).toContain(`](${ALBUM_SITE_URL}/)`);
    expect(txt).toContain(`](${GIFTS_SITE_URL}/)`);
    expect(txt).toContain('(https://yarntrails.com/baby/book)');
    expect(txt).toContain('(https://yarntrails.com/vaccination)');
    for (const guide of guides) expect(txt, guide.slug).toContain(`(https://yarntrails.com/guides/${guide.slug})`);
  });

  it('lists only pages the sitemap lists, one to a line', () => {
    const listed = new Set(entries.map((entry) => `https://yarntrails.com${entry.path === '/' ? '/' : entry.path}`));
    const ours = [...txt.matchAll(/\]\((https:\/\/yarntrails\.com[^)]*)\)/g)].map((match) => match[1]);
    expect(ours.length).toBeGreaterThan(20);
    for (const url of ours) expect(listed.has(url), url).toBe(true);
    for (const line of txt.split('\n').filter((l) => l.startsWith('- ['))) expect(line).toMatch(/^- \[[^\]]+\]\(https:\/\/[^)\s]+\)/);
    expect(txt).not.toMatch(/\/(admin|account|login)\b/);
  });

  it('keeps a stray line break in a description from breaking the list', () => {
    const odd = buildLlmsTxt([{ path: '/about', title: 'About\nUs', description: 'One\n\n- two', priority: 0.7 }]);
    expect(odd).toContain('- [About Us](https://yarntrails.com/about): One - two');
  });
});

describe('the Album’s front page', () => {
  it('is listed under a title that says what it is', () => {
    const meta = getStaticMeta(ROUTES.babyBook);
    expect(meta.title).toMatch(/album/i);
    expect(meta.description).toContain(ALBUM_NAME);
  });

  it('gives crawlers the same intro and questions the screen shows', () => {
    expect(hubSeoHeading(ROUTES.babyBook)).toContain(ALBUM_NAME);
    const intro = hubSeoIntroHtml(ROUTES.babyBook);
    expect(intro).toContain(`href="${ALBUM_SITE_URL}/"`);
    expect(intro).toContain(`href="${GIFTS_SITE_URL}/"`);
    const faq = getProductPageFaqs(ROUTES.babyBook);
    expect(faq.faqs.length).toBeGreaterThanOrEqual(4);
    // The free limits are read from the same constants the gates use.
    expect(faq.faqs.find((item) => /free/i.test(item.q)).a).toContain(`${ENTITLEMENT_LIMITS.photosPerMonth} photos a month`);
  });
});

describe('the Plus page for a crawler', () => {
  const html = premiumBodyHtml({ heading: 'Turn milestones into their story', lead: 'Lead' });

  it('carries the plan comparison the page shows, and the India prices', () => {
    for (const row of PLAN_LIMIT_ROWS) expect(html, row.id).toContain(`<th scope="row">${row.label}</th>`);
    expect(html).toContain('₹399 a month or ₹2,499 a year');
    expect(html).toContain(`href="${ROUTES.babyBook}"`);
    expect((html.match(/<h1>/g) || []).length).toBe(1);
  });
});

describe('links between the three sites', () => {
  it('are on the home page, for visitors and for crawlers', () => {
    const hrefs = HOMEPAGE_COPY.links.map((link) => link.href).filter(Boolean);
    expect(hrefs).toEqual([`${ALBUM_SITE_URL}/`, `${GIFTS_SITE_URL}/`]);
    const html = homepageBodyHtml();
    for (const href of hrefs) expect(html).toContain(`href="${href}"`);
    expect(html).not.toContain('href="undefined"');
  });

  it('are in the footer, and every footer link goes somewhere', () => {
    const links = FOOTER_SECTIONS.flatMap((section) => section.links);
    expect(links.map((link) => link.href).filter(Boolean)).toEqual([`${ALBUM_SITE_URL}/`, `${GIFTS_SITE_URL}/`]);
    for (const link of links) expect(Boolean(link.to) !== Boolean(link.href), link.label).toBe(true);
  });
});

describe('telling Bing', () => {
  it('adds the ownership tag only for a plain code, and only once', () => {
    const page = '<html><head><title>x</title></head><body></body></html>';
    const tagged = withBingVerification(page, 'A1B2C3D4E5F6A7B8C9D0E1F2A3B4C5D6');
    expect(tagged).toContain('<meta name="msvalidate.01" content="A1B2C3D4E5F6A7B8C9D0E1F2A3B4C5D6" />');
    expect(withBingVerification(tagged, 'A1B2C3D4E5F6A7B8C9D0E1F2A3B4C5D6')).toBe(tagged);
    for (const bad of [undefined, '', 'short', '"><script>alert(1)</script>', 'has spaces in it']) expect(withBingVerification(page, bad)).toBe(page);
  });

  it('submits only a site’s own pages from its sitemap', () => {
    const xml = '<urlset><url><loc>https://book.yarntrails.com/</loc></url><url><loc> https://book.yarntrails.com/catalog?a=1&amp;b=2 </loc></url><url><loc>https://elsewhere.example/x</loc></url><url><loc>https://book.yarntrails.com.evil.example/</loc></url></urlset>';
    expect(sitemapUrls(xml, 'https://book.yarntrails.com')).toEqual(['https://book.yarntrails.com/', 'https://book.yarntrails.com/catalog?a=1&b=2']);
  });
});
