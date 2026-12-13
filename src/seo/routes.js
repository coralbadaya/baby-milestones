/**
 * Indexable vs non-indexable public URL inventory.
 * Source of truth for sitemap, robots, and prerender (not Next.js — this is Vite + React Router).
 */
import { SEO_DEFAULT_DESCRIPTION } from '../constants/brand.js';
import { PLUS_PROMO_ENDS_LABEL, PLUS_PROMO_OPEN } from '../constants/premium.js';
import { ROUTES } from '../routes.js';
import { normalizePath } from './urls.js';
import { ROBOTS_NOINDEX } from './metadata.js';

/** Static marketing / product pages that should be indexed. */
export const INDEXABLE_STATIC_PAGES = [
  {
    path: ROUTES.home,
    title: null,
    homepage: true,
    description: SEO_DEFAULT_DESCRIPTION,
    changefreq: 'weekly',
    priority: 1,
  },
  {
    path: ROUTES.baby,
    title: 'My Baby',
    description: 'Track baby monthly milestones from newborn to 36 months — checklists, DIY play, and care on one timeline.',
    changefreq: 'weekly',
    priority: 0.9,
  },
  {
    path: ROUTES.momCare,
    title: 'Mom Care',
    description: 'Postpartum recovery timeline, week-by-week self-care, and gentle guidance for new mothers.',
    changefreq: 'weekly',
    priority: 0.9,
  },
  {
    path: ROUTES.essentials,
    title: 'Essentials',
    description: 'Curated baby shopping checklists, vaccination tracking, and age-aware travel tips.',
    changefreq: 'weekly',
    priority: 0.8,
  },
  {
    path: ROUTES.shopping,
    title: 'Shopping Checklist',
    description: 'Month-by-month baby shopping checklist plus a newborn essentials guide — investment pieces, not clutter.',
    changefreq: 'monthly',
    priority: 0.6,
  },
  {
    path: ROUTES.travel,
    title: 'Travel with Baby',
    description: 'Age-aware travel tips for flights, road trips, and long-haul journeys with a baby.',
    changefreq: 'monthly',
    priority: 0.6,
  },
  {
    path: ROUTES.vaccination,
    title: 'Baby vaccination tracker — India IAP/UIP, CDC, custom',
    description: 'Track baby vaccines with India IAP/UIP, CDC, or a custom list. Educational only — confirm every dose with your pediatrician.',
    changefreq: 'monthly',
    priority: 0.8,
  },
  {
    path: ROUTES.milestones,
    title: 'Baby milestones month by month (newborn to 3 years)',
    description: 'Every month from newborn to three years on one page: what often shows up, as a range not a deadline, with a checklist for each month.',
    changefreq: 'monthly',
    priority: 0.8,
  },
  {
    path: ROUTES.progress,
    title: 'Progress',
    description: 'See milestone progress across physical and emotional development from newborn to three years.',
    changefreq: 'monthly',
    priority: 0.5,
  },
  {
    path: ROUTES.sources,
    title: 'Medical Sources & Citations',
    description: 'WHO, CDC, AAP, and IAP citations behind Yarn Trails. India tracker copy uses IAP/UIP as a reference, not an endorsement.',
    changefreq: 'yearly',
    priority: 0.6,
  },
  {
    path: ROUTES.premium,
    title: 'Yarn Trails Plus — Album',
    description: PLUS_PROMO_OPEN
      ? `Plus features are open as a promo through ${PLUS_PROMO_ENDS_LABEL}. Paid Plus in India is from ₹399/month or ₹2,499/year.`
      : 'Basic milestone tracking is free. Plus in India from ₹399/month or ₹2,499/year — AI stories, the flip-book, and HD memories.',
    changefreq: 'monthly',
    priority: 0.7,
  },
  {
    path: ROUTES.guides,
    title: 'Guides & Articles',
    description: 'Guides on baby monthly milestones, India vaccination, starting solids, nursery rhymes, and early parenthood.',
    changefreq: 'weekly',
    priority: 0.9,
  },
  {
    path: ROUTES.milestoneCardsTool,
    title: 'Free Printable Milestone Cards',
    description: 'Download printable monthly milestone cards for baby photos — a free tool from Yarn Trails.',
    changefreq: 'monthly',
    priority: 0.8,
  },
  {
    path: ROUTES.faq,
    title: 'Frequently Asked Questions',
    description: 'What Yarn Trails is, who it is for, and answers about milestones, mom care, privacy, and the app.',
    changefreq: 'monthly',
    priority: 0.7,
  },
  {
    path: ROUTES.about,
    title: 'About Us',
    description: 'Coral left a customer-facing banking career to be a full-time mother, and built Yarn Trails for the mothers a few months behind her.',
    changefreq: 'monthly',
    priority: 0.7,
  },
  {
    path: ROUTES.contact,
    title: 'Contact Us',
    description: 'Get in touch with the Yarn Trails team — partnerships, press, and questions.',
    changefreq: 'yearly',
    priority: 0.4,
  },
  {
    path: ROUTES.feedback,
    title: 'Share Feedback',
    description: 'Tell Yarn Trails what you love, what is missing, or what is not working — a tap and a short note is enough.',
    changefreq: 'yearly',
    priority: 0.4,
  },
  {
    path: ROUTES.editorialPolicy,
    title: 'How We Research',
    description: 'How Yarn Trails researches, sources, and reviews educational content for new mothers.',
    changefreq: 'yearly',
    priority: 0.5,
  },
  {
    path: ROUTES.reviewers,
    title: 'Medical Reviewers',
    description: 'How health-related Yarn Trails content is reviewed for accuracy and responsibility.',
    changefreq: 'yearly',
    priority: 0.5,
  },
  {
    path: ROUTES.privacy,
    title: 'Privacy Policy',
    description: 'How Yarn Trails handles baby data, accounts, and optional analytics.',
    changefreq: 'yearly',
    priority: 0.3,
  },
  {
    path: ROUTES.terms,
    title: 'Terms of Service',
    description: 'Terms of use for the Yarn Trails website and membership.',
    changefreq: 'yearly',
    priority: 0.3,
  },
  {
    path: ROUTES.cookies,
    title: 'Cookie Policy',
    description: 'How Yarn Trails uses essential storage and optional analytics cookies.',
    changefreq: 'yearly',
    priority: 0.3,
  },
  {
    path: ROUTES.medicalDisclaimer,
    title: 'Medical Disclaimer',
    description: 'Yarn Trails is educational only and is not a substitute for professional medical advice.',
    changefreq: 'yearly',
    priority: 0.4,
  },
  {
    path: ROUTES.accessibility,
    title: 'Accessibility Statement',
    description: 'Yarn Trails accessibility commitments and how to report barriers.',
    changefreq: 'yearly',
    priority: 0.3,
  },
];

/** Public community hubs with unique content. `/community/create` is a form — not indexed. */
export const INDEXABLE_COMMUNITY_TABS = [
  {
    path: ROUTES.communityTab('feed'),
    title: 'Mom Feed',
    description: 'Memories, milestones, and notes shared by mothers in the Yarn Trails community.',
    changefreq: 'daily',
    priority: 0.6,
  },
  {
    path: ROUTES.communityTab('recipes'),
    title: 'Baby Recipes',
    description: 'Baby food recipes and first foods — community purées, khichdi, and finger foods for starting solids.',
    changefreq: 'weekly',
    priority: 0.6,
  },
  {
    path: ROUTES.communityTab('tips'),
    title: 'Parenting Tips',
    description: 'Practical parenting tips from other mothers on sleep, feeding, teething, and everyday care.',
    changefreq: 'weekly',
    priority: 0.6,
  },
];

/**
 * Path prefixes that must not appear in the sitemap and should be noindex.
 * Prefix match (e.g. `/admin` also covers `/admin/inbox`).
 */
export const NON_INDEXABLE_PREFIXES = [
  '/admin',
  '/login',
  '/signup',
  '/verify-email',
  '/account',
  '/api/',
  '/baby/book',
  '/book/voice-invite',
  '/story/preview',
  '/newsletter/unsubscribe',
  '/community/create',
  '/dev/',
];

/**
 * robots.txt Disallow values — public content is allowed by default.
 *
 * `/baby/book` is deliberately NOT here although it is noindex. Guides, Plus
 * and Today all link to it, so search engines find the address. A page that
 * is blocked cannot have its "noindex" read, and the bare address can then be
 * listed anyway. Left crawlable, the noindex is seen and the page stays out.
 * It serves nothing private: a parent's book loads only in their own browser.
 */
export const ROBOTS_DISALLOW = [
  '/admin',
  '/login',
  '/signup',
  '/verify-email',
  '/account',
  '/api/',
  '/book/voice-invite',
  '/story/preview',
  '/newsletter/unsubscribe',
  '/community/create',
  '/dev/',
];

/** The baby book is a private tool; the page that answers baby-book searches is the guide. */
export const BABY_BOOK_META = {
  title: 'Album',
  description: 'Your baby’s first year, month by month: your photos, an illustrated story for each month, and a flipbook to share with family.',
  robots: ROBOTS_NOINDEX,
};

export const COMMUNITY_CREATE_META = {
  title: 'Share a Memory',
  description: 'Post a milestone, tip, or sweet moment for other mothers.',
  robots: ROBOTS_NOINDEX,
};

/**
 * Client-only routes that must exist as `dist/<path>/index.html` so Vercel
 * does not 404 before the SPA rewrite (especially with `cleanUrls`).
 * Keep these out of the sitemap — they are noindex shells.
 */
export const SPA_SHELL_PAGES = [
  { path: ROUTES.login, title: 'Sign In' },
  { path: ROUTES.signup, title: 'Create Account' },
  { path: ROUTES.verifyEmail, title: 'Verify Email' },
  { path: ROUTES.account, title: 'Account' },
  { path: ROUTES.admin, title: 'Admin' },
  { path: ROUTES.adminInsights, title: 'Admin Insights' },
  { path: ROUTES.adminInbox, title: 'Admin Inbox' },
  { path: ROUTES.adminUsers, title: 'Admin Users' },
  { path: ROUTES.adminPromos, title: 'Admin Promo codes' },
  { path: ROUTES.adminBilling, title: 'Admin Billing' },
  { path: ROUTES.adminNewsletter, title: 'Admin Newsletter' },
  { path: ROUTES.adminCommunity, title: 'Admin Community' },
  { path: ROUTES.adminDiy, title: 'Admin DIY' },
  { path: ROUTES.adminGuides, title: 'Admin Guides' },
  { path: ROUTES.babyBook, title: BABY_BOOK_META.title, description: BABY_BOOK_META.description },
  { path: ROUTES.newsletterUnsubscribe, title: 'Unsubscribe' },
  { path: ROUTES.communityTab('create'), title: 'Share a Memory' },
];

/** @param {string} path */
export function getStaticMeta(path) {
  const normalized = normalizePath(path);
  return INDEXABLE_STATIC_PAGES.find((page) => page.path === normalized)
    || INDEXABLE_COMMUNITY_TABS.find((page) => page.path === normalized)
    || null;
}

/**
 * @param {string} pathname
 */
export function isNonIndexablePath(pathname) {
  const path = normalizePath(pathname);
  return NON_INDEXABLE_PREFIXES.some((prefix) => {
    if (prefix.endsWith('/')) return path.startsWith(prefix.slice(0, -1)) || path.startsWith(prefix);
    return path === prefix || path.startsWith(`${prefix}/`);
  });
}

/**
 * @param {string} pathname
 */
export function isIndexablePath(pathname) {
  return !isNonIndexablePath(pathname);
}

/**
 * Build the full indexable URL list from static pages, community hubs,
 * published guides, and month trackers (1–36).
 *
 * @param {{ slug: string, title: string, description?: string, updated?: string }[]} guides
 * @param {{ month?: number, title?: string, summary?: string }[]} [milestones]
 */
export function getIndexableEntries(guides = [], milestones = []) {
  /** @type {{ path: string, title?: string, description?: string, lastModified?: string, changefreq: string, priority: number, homepage?: boolean, type?: string }[]} */
  const entries = [];
  const seen = new Set();

  const push = (entry) => {
    const path = normalizePath(entry.path);
    if (!path || seen.has(path) || isNonIndexablePath(path)) return;
    seen.add(path);
    entries.push({ ...entry, path });
  };

  for (const page of INDEXABLE_STATIC_PAGES) push(page);
  for (const tab of INDEXABLE_COMMUNITY_TABS) push(tab);

  for (const guide of guides) {
    if (!guide?.slug) continue;
    push({
      path: ROUTES.guide(guide.slug),
      title: guide.title,
      description: guide.description,
      lastModified: isIsoDate(guide.updated) ? guide.updated : undefined,
      changefreq: 'monthly',
      priority: 0.8,
      type: 'article',
    });
  }

  const monthMeta = new Map((milestones || []).map((m) => [m.month, m]));
  for (let month = 1; month <= 36; month += 1) {
    const data = monthMeta.get(month);
    push({
      path: ROUTES.month(month),
      title: data?.title ? `Month ${month}: ${data.title}` : `Month ${month} Milestones`,
      description:
        data?.summary
        || `Developmental milestones, activities, and care for month ${month} — from newborn to toddler.`,
      changefreq: 'monthly',
      priority: 0.7,
    });
  }

  return entries;
}

/** @param {string} [value] */
function isIsoDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}
