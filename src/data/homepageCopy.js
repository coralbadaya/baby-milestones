/**
 * Logged-out welcome copy — shared by WelcomeHero, Home intro, and prerender.
 * Keep crawler HTML and the visible welcome UI in lockstep (no cloaking).
 */
import { ALBUM_SITE_URL, BRAND_NAME, BRAND_SLUG, CONTACT_EMAIL, CONTACT_PHONE_DISPLAY, FOUNDER_NAME, GIFTS_SITE_URL, HOME_COUNTRY_NAME, SITE_URL } from '../constants/brand.js';
import { ENTITLEMENT_LIMITS, PLUS_PROMO_OPEN } from '../constants/premium.js';
import { ROUTES } from '../routes.js';
import { HERO_SIZE, heroSources, pageImages } from './pageImages.js';
import { escapeHtml } from '../seo/prerenderHtml.js';

export const HOMEPAGE_COPY = {
  h1: 'See this month with your baby.',
  subtitle:
    'Milestones, vaccines, and memories in one place. Free to start. A range, not a race.',
  purpose:
    'This month: milestones, an India vaccination schedule, recovery, and memories.',
  intro:
    BRAND_NAME
    + ` is a baby milestone tracker for families — also easy to find as ${BRAND_SLUG} at ${SITE_URL.replace('https://', '')}. `
    + 'Set a birth date to open this month: what often shows up, which vaccines are commonly due on an India schedule, and a calm place for memories. Basic tracking stays free on this phone until you create an account.',
  sections: [
    {
      heading: 'What Yarn Trails is',
      paragraphs: [
        BRAND_NAME
        + ' follows development as a range, not a deadline. Month-by-month baby milestones and Watch For notes sit next to an India IAP and UIP style vaccination tracker — read the India vaccination tracker guide — and postpartum recovery, so the mother’s care is not an afterthought. Guidance is educational, sourced from WHO, CDC, AAP, and IAP, and written for one-handed use at 3am.',
        'The art of early motherhood, here, means sequence: what tends to happen this month, what to watch for without panic, and what can wait until morning.',
      ],
    },
    {
      heading: 'Who it is for',
      paragraphs: [
        'New mothers, fathers, and grandparents through the first 36 months, starting with families in India. The tone is warm and unhurried — a record and a schedule, without a feed, a race, or alarm.',
      ],
    },
    {
      heading: 'What you can do free',
      paragraphs: [
        'Follow baby monthly milestones from newborn to three years, open the India vaccination schedule, and read guides on development and recovery — without an account. A birth date is enough to see this month. Create a free account when you want that record on another phone.',
        'The private album holds stories and photos, month by month. It is optional, and is not required to track the month. Start from Today: My Baby, the album, My Care, Essentials, or Guides.',
      ],
    },
    {
      // Who founded it and how to write to us, in words on the page, not only in the footer.
      heading: 'Who is behind Yarn Trails',
      paragraphs: [
        BRAND_NAME
        + ` was founded by ${FOUNDER_NAME}, who left a customer-facing career in banking to be a full-time mother, and built it for the mothers a few months behind. It is run from ${HOME_COUNTRY_NAME}, by the same team as the album and book studio at book.yarntrails.com and the gift boxes at gifts.yarntrails.com.`,
        `Write to ${CONTACT_EMAIL}, or call or WhatsApp ${CONTACT_PHONE_DISPLAY}. We aim to reply within a few business days.`,
      ],
    },
  ],
  links: [
    { to: ROUTES.baby, label: 'My Baby' },
    { to: ROUTES.babyBook, label: 'Album' },
    { to: ROUTES.momCare, label: 'My Care' },
    { to: ROUTES.essentials, label: 'Essentials' },
    { to: ROUTES.guide('vaccination-tracker-india'), label: 'India vaccination tracker' },
    { to: ROUTES.guide('baby-monthly-milestones'), label: 'Baby monthly milestones' },
    { to: ROUTES.guides, label: 'Guides' },
    // Our two other sites. `href` leaves this one.
    { href: `${ALBUM_SITE_URL}/`, label: 'Book studio' },
    { href: `${GIFTS_SITE_URL}/`, label: 'Gift boxes' },
    { to: ROUTES.about, label: 'About' },
    { to: ROUTES.contact, label: 'Contact' },
  ],
};

/**
 * One-tap jobs on Today. Welcome intro may list extra crawler links (milestone guide).
 * Plus is not sold on Today: it has its own page, reached from the header and the footer.
 * Five tiles: today.css lays them out as three and two.
 */
export const HOME_JOBS = [
  { to: ROUTES.baby, label: 'My Baby', detail: 'Milestones, free', icon: 'baby', tone: 'peach' },
  { to: ROUTES.essentials, label: 'Essentials', detail: 'Shopping, travel, vaccines', icon: 'shopping-cart', tone: 'mint' },
  { to: ROUTES.momCare, label: 'My Care', detail: 'Your recovery', icon: 'heart', tone: 'rose' },
  { to: ROUTES.babyBook, label: 'Album', detail: PLUS_PROMO_OPEN ? 'Stories and a flipbook' : `${ENTITLEMENT_LIMITS.storiesTotal} stories free`, icon: 'books', tone: 'lilac' },
  { to: ROUTES.guides, label: 'Guides', detail: 'Read by month', icon: 'book-open', tone: 'sky' },
];

/** Must match the `sizes` HeroScenes gives the same picture, so both pick one file. */
export const HOME_HERO_SIZES = '(min-width: 960px) 45vw, 100vw';

/**
 * The welcome banner's first photograph, for the page's first HTML. It is the
 * largest thing on the welcome screen, so it has to start loading with the
 * document and not wait for the app's code. index.html sizes it (`.seo-hero`)
 * to the banner it becomes.
 */
function homepageHeroHtml() {
  const { src, alt } = pageImages.home;
  const sources = heroSources(src)
    .map((source) => `<source type="${source.type}" srcset="${escapeHtml(source.srcSet)}" sizes="${HOME_HERO_SIZES}">`)
    .join('');
  return `<picture>${sources}<img class="seo-hero" src="${src}" alt="${escapeHtml(alt)}" width="${HERO_SIZE.width}" height="${HERO_SIZE.height}" fetchpriority="high" decoding="async"></picture>`;
}

/**
 * Crawler-visible homepage body — the welcome banner's photograph, then the
 * same words as the logged-out welcome intro.
 * @returns {string}
 */
export function homepageBodyHtml() {
  const { h1, subtitle, purpose, intro, sections, links } = HOMEPAGE_COPY;
  const sectionHtml = sections.map((block) => {
    const heading = `<h2>${escapeHtml(block.heading)}</h2>`;
    const paragraphs = (block.paragraphs || [])
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join('');
    return `${heading}${paragraphs}`;
  }).join('');
  const nav = `<p>${links
    .map((link) => `<a href="${escapeHtml(link.to || link.href)}">${escapeHtml(link.label)}</a>`)
    .join(' · ')}</p>`;
  return `<article>
    ${homepageHeroHtml()}
    <h1>${escapeHtml(h1)}</h1>
    <p>${escapeHtml(subtitle)}</p>
    <p>${escapeHtml(purpose)}</p>
    <p>${escapeHtml(intro)}</p>
    ${sectionHtml}
    ${nav}
  </article>`;
}
