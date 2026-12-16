/**
 * llms.txt: a plain-text map of the site for AI assistants, in the format at
 * llmstxt.org. Built from the same page inventory as the sitemap, so it lists
 * exactly the pages search engines are given and cannot drift from them.
 */
import {
  ALBUM_NAME,
  ALBUM_SITE_URL,
  BRAND_DESCRIPTION,
  BRAND_NAME,
  CONTACT_EMAIL,
  CONTACT_PHONE_DISPLAY,
  FOUNDER_NAME,
  GIFTS_NAME,
  GIFTS_SITE_URL,
  HOME_COUNTRY_NAME,
  SITE_URL,
} from '../constants/brand.js';
import { liveSocialUrls } from '../utils/structuredData.js';
import { buildCanonicalUrl } from './urls.js';

/** One line, so a description cannot break the list it sits in. */
const oneLine = (text) => String(text || '').replace(/\s+/g, ' ').trim();

const link = (entry) => {
  const label = oneLine(entry.title) || BRAND_NAME;
  const about = oneLine(entry.description);
  return `- [${label}](${buildCanonicalUrl(entry.path)})${about ? `: ${about}` : ''}`;
};

/**
 * @param {{ path: string, title?: string|null, description?: string, priority?: number }[]} entries
 *   from getIndexableEntries()
 * @returns {string}
 */
export function buildLlmsTxt(entries = []) {
  const isGuide = (path) => path.startsWith('/guides/');
  const isMonth = (path) => /^\/month\/\d+$/.test(path);
  const pages = entries.filter((e) => e.path !== '/' && !isGuide(e.path) && !isMonth(e.path));
  // Product and help pages first; legal pages (low priority in the sitemap) are left to the sitemap.
  const main = pages.filter((e) => (e.priority ?? 0.5) >= 0.5);
  const guides = entries.filter((e) => isGuide(e.path));
  const months = entries.filter((e) => isMonth(e.path)).map((e) => Number(e.path.split('/').pop()));

  const sections = [
    `# ${BRAND_NAME}`,
    `> ${BRAND_DESCRIPTION}`,
    `${BRAND_NAME} is not a knitting or yarn site. Its health content is educational, sourced from WHO, CDC, AAP and IAP, and is not medical advice.`,
    [
      '## Yarn Trails sites',
      '',
      `- [${BRAND_NAME}](${SITE_URL}/): baby milestones month by month from newborn to three years, an India vaccination schedule, postpartum care, guides, and a private album`,
      `- [${ALBUM_NAME}](${ALBUM_SITE_URL}/): the baby album and book studio. Pick a design, add photos, and export a print-ready book`,
      `- [${GIFTS_NAME}](${GIFTS_SITE_URL}/): a keepsake book, a toy, something to wear and a card, packed in one box`,
    ].join('\n'),
    [
      '## Who runs it and how to reach us',
      '',
      `- Founded by ${FOUNDER_NAME}, who left a career in banking to be a full-time mother, and run from ${HOME_COUNTRY_NAME}: [About ${BRAND_NAME}](${SITE_URL}/about)`,
      `- Email ${CONTACT_EMAIL}, call or WhatsApp ${CONTACT_PHONE_DISPLAY}, or use the form: [Contact](${SITE_URL}/contact)`,
      ...liveSocialUrls().map((url) => `- ${url}`),
    ].join('\n'),
    main.length ? ['## Main pages', '', ...main.map(link)].join('\n') : '',
    guides.length ? ['## Guides', '', ...guides.map(link)].join('\n') : '',
    months.length
      ? [
        '## Month by month',
        '',
        `- Each month from ${Math.min(...months)} to ${Math.max(...months)} has its own page of milestones, play ideas and things to watch for, at ${SITE_URL}/month/<number>, for example ${SITE_URL}/month/6`,
      ].join('\n')
      : '',
  ];
  return `${sections.filter(Boolean).join('\n\n')}\n`;
}
