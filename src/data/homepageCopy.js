/**
 * Logged-out welcome copy — shared by WelcomeHero, Home intro, and prerender.
 * Keep crawler HTML and the visible welcome UI in lockstep (no cloaking).
 */
import { BRAND_NAME, BRAND_SLUG, SITE_URL } from '../constants/brand.js';
import { ENTITLEMENT_LIMITS, PLUS_PROMO_OPEN } from '../constants/premium.js';
import { ROUTES } from '../routes.js';
import { escapeHtml } from '../seo/prerenderHtml.js';

const PLUS_INCLUDES = 'unlimited stories, the flipbook, your voice, HD photos, and family seats';

/** What Basic includes and what Plus adds. Shown under the home tiles. */
export function homePlusLine(isPlus) {
  if (PLUS_PROMO_OPEN) return `Stories, the flipbook, your voice, HD photos, and family seats.`;
  const stories = ENTITLEMENT_LIMITS.storiesTotal;
  if (isPlus) return `Plus is on this account: ${PLUS_INCLUDES}.`;
  return `Basic is milestones, vaccines, recovery, and ${stories} stories. Plus is ${PLUS_INCLUDES}.`;
}

/** Same split on the baby-book card. The open promo is explained only on Plus. */
export function bookPlusLine(isPlus) {
  if (PLUS_PROMO_OPEN) return '';
  const stories = ENTITLEMENT_LIMITS.storiesTotal;
  if (isPlus) return `Plus is on this account: ${PLUS_INCLUDES}.`;
  return `Basic includes ${stories} stories. Plus is ${PLUS_INCLUDES}.`;
}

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
        `${homePlusLine(false)} It is optional. A private baby book is not required to track the month. Start from Today: My Baby, the baby book, My Care, Essentials, Guides, or Plus.`,
      ],
    },
  ],
  links: [
    { to: ROUTES.baby, label: 'My Baby' },
    { to: ROUTES.babyBook, label: 'Baby book' },
    { to: ROUTES.momCare, label: 'My Care' },
    { to: ROUTES.essentials, label: 'Essentials' },
    { to: ROUTES.guide('vaccination-tracker-india'), label: 'India vaccination tracker' },
    { to: ROUTES.guide('baby-monthly-milestones'), label: 'Baby monthly milestones' },
    { to: ROUTES.guides, label: 'Guides' },
    { to: ROUTES.premium, label: 'Plus' },
  ],
};

/** One-tap jobs on Today. Welcome intro may list extra crawler links (milestone guide). */
export const HOME_JOBS = [
  { to: ROUTES.baby, label: 'My Baby', detail: 'Milestones, free', icon: 'baby', tone: 'peach' },
  { to: ROUTES.essentials, label: 'Essentials', detail: 'Shopping, travel, vaccines', icon: 'shopping-cart', tone: 'mint' },
  { to: ROUTES.momCare, label: 'My Care', detail: 'Your recovery', icon: 'heart', tone: 'rose' },
  { to: ROUTES.babyBook, label: 'Baby book', detail: PLUS_PROMO_OPEN ? 'Stories and a flipbook' : `${ENTITLEMENT_LIMITS.storiesTotal} stories free`, icon: 'books', tone: 'lilac' },
  { to: ROUTES.guides, label: 'Guides', detail: 'Read by month', icon: 'book-open', tone: 'sky' },
  { to: ROUTES.premium, label: 'Plus', detail: PLUS_PROMO_OPEN ? 'Stories and the flipbook' : 'Unlimited stories and the flipbook', icon: 'sparkles', tone: 'plus' },
];

/**
 * Crawler-visible homepage body — same words as the logged-out welcome intro.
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
    .map((link) => `<a href="${escapeHtml(link.to)}">${escapeHtml(link.label)}</a>`)
    .join(' · ')}</p>`;
  return `<article>
    <h1>${escapeHtml(h1)}</h1>
    <p>${escapeHtml(subtitle)}</p>
    <p>${escapeHtml(purpose)}</p>
    <p>${escapeHtml(intro)}</p>
    ${sectionHtml}
    ${nav}
  </article>`;
}
