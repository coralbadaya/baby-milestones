import { ALBUM_SITE_URL, GIFTS_SITE_URL } from './constants/brand.js';
import { babyBookStoriesPath } from './utils/bookStoryMonth.js';

/** App route paths — use these for links and redirects */
export const ROUTES = {
  home: '/',
  baby: '/baby',
  babyMoments: '/baby#moments',
  babyBook: '/baby/book',
  babyBookTab: (tab) => `/baby/book/${tab}`,
  babyBookStories: (month) => babyBookStoriesPath(month),
  bookIdeaMade: (id) => `/baby/book/ideas/made/${id}`,
  voiceInvite: (token) => `/book/voice-invite/${token}`,
  babyStory: '/baby#story',
  essentials: '/essentials',
  premium: '/pricing',
  /** Old address of the pricing page; redirects to ROUTES.premium. */
  premiumLegacy: '/premium',
  storyPreview: (token) => `/story/preview/${token}`,
  milestoneCardsTool: '/tools/milestone-cards',
  /** Vite `import.meta.env.DEV` only — not in production builds */
  devPageTurnPlayground: '/dev/page-turn-playground',
  milestones: '/milestones',
  month: (n) => `/month/${n}`,
  shopping: '/shopping',
  vaccination: '/vaccination',
  travel: '/travel',
  travelTab: (type) => `/travel#${type}`,
  momCare: '/mom-care',
  momCareTab: (topic) => `/mom-care#${topic}`,
  community: '/community',
  communityTab: (tab) => `/community/${tab}`,
  communityItem: (tab, slug) => `/community/${tab}/${encodeURIComponent(slug)}`,
  progress: '/progress',
  sources: '/sources',

  // Learn / content
  guides: '/guides',
  guide: (slug) => `/guides/${slug}`,
  faq: '/faq',

  // Company / trust
  about: '/about',
  contact: '/contact',
  feedback: '/feedback',
  editorialPolicy: '/editorial-policy',
  reviewers: '/medical-reviewers',

  // Legal
  privacy: '/privacy',
  terms: '/terms',
  cookies: '/cookies',
  medicalDisclaimer: '/medical-disclaimer',
  accessibility: '/accessibility',

  // Auth & account
  login: '/login',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  signup: '/signup',
  verifyEmail: '/verify-email',
  account: '/account',

  // Admin (staff / admin roles)
  admin: '/admin',
  adminInsights: '/admin/insights',
  adminInbox: '/admin/inbox',
  adminUsers: '/admin/users',
  adminUser: (userId) => `/admin/users/${userId}`,
  adminPromos: '/admin/promos',
  adminBilling: '/admin/billing',
  adminShop: '/admin/shop',
  adminDiy: '/admin/diy',
  adminDiyImage: (activityId) => `/admin/diy/${activityId}`,
  adminGuides: '/admin/guides',
  adminNewsletter: '/admin/newsletter',
  adminCommunity: '/admin/community',
  adminCommunityPost: (id) => `/admin/community/posts/${id}`,
  newsletterUnsubscribe: '/newsletter/unsubscribe',
};

export const COMMUNITY_TABS = ['feed', 'recipes', 'tips', 'create'];

export function isCommunityTab(tab) {
  return COMMUNITY_TABS.includes(tab);
}

/**
 * Primary nav (journey order). `pages` lists the named destinations inside a
 * section, using the title that page shows. The bar label is the section.
 */
export const PRIMARY_NAV = [
  {
    key: 'today',
    to: ROUTES.home,
    label: 'Today',
    mobileLabel: 'Today',
    icon: 'home',
    pages: [
      { to: ROUTES.home, label: 'Today' },
      { to: ROUTES.progress, label: 'Progress' },
    ],
  },
  { key: 'book', to: ROUTES.babyBook, label: 'Album', mobileLabel: 'Album', icon: 'books' },
  {
    key: 'community',
    to: ROUTES.communityTab('feed'),
    label: 'Community',
    mobileLabel: 'Community',
    icon: 'speech-bubble',
    pages: [
      { to: ROUTES.communityTab('feed'), label: 'Mom Feed' },
      { to: ROUTES.communityTab('recipes'), label: 'Baby Recipes' },
      { to: ROUTES.communityTab('tips'), label: 'Parenting Tips' },
    ],
  },
  {
    key: 'baby',
    to: ROUTES.baby,
    label: 'My Baby',
    mobileLabel: 'Baby',
    icon: 'baby',
    pages: [
      { to: ROUTES.baby, label: 'My Baby' },
      { to: ROUTES.milestones, label: 'All milestones' },
      { to: ROUTES.vaccination, label: 'Vaccination' },
      { to: ROUTES.essentials, label: 'Essentials' },
      { to: ROUTES.shopping, label: 'Shopping' },
      { to: ROUTES.travel, label: 'Travel' },
    ],
  },
  { key: 'momCare', to: ROUTES.momCare, label: 'My Care', mobileLabel: 'Care', icon: 'heart' },
  { key: 'guides', to: ROUTES.guides, label: 'Guides', mobileLabel: 'Guides', icon: 'book-open' },
];


/**
 * Phone bottom bar: the four jobs a parent comes back for, plus More.
 * Every route lights exactly one tab (mobileTabFromPath).
 */
export const MOBILE_TABS = [
  { key: 'today', to: ROUTES.home, label: 'Today', icon: 'home' },
  { key: 'book', to: ROUTES.babyBook, label: 'Album', icon: 'books' },
  { key: 'community', to: ROUTES.communityTab('feed'), label: 'Community', icon: 'speech-bubble' },
  { key: 'baby', to: ROUTES.baby, label: 'Baby', icon: 'baby' },
  { key: 'more', to: null, label: 'More', icon: 'list' },
];

/** What the More sheet holds, in groups. */
export const MORE_MENU = [
  {
    heading: 'Care and everyday',
    links: [
      { to: ROUTES.momCare, label: 'My Care', icon: 'heart', meta: 'Your recovery, week by week' },
      { to: ROUTES.essentials, label: 'Essentials', icon: 'shopping-cart', meta: 'Shopping, travel and vaccines' },
      { to: ROUTES.vaccination, label: 'Vaccination', icon: 'syringe', meta: 'Doses, dates and reminders' },
      { to: ROUTES.shopping, label: 'Shopping checklist', icon: 'clipboard' },
      { to: ROUTES.travel, label: 'Travel with baby', icon: 'airplane' },
      { to: ROUTES.milestones, label: 'All milestones', icon: 'calendar', meta: 'Every month, newborn to 3 years' },
      { to: ROUTES.progress, label: 'Progress', icon: 'bar-chart', meta: 'What you have ticked so far' },
    ],
  },
  {
    heading: 'Read',
    links: [
      { to: ROUTES.guides, label: 'Guides', icon: 'book-open', meta: 'Calm answers, with sources' },
      { to: ROUTES.faq, label: 'FAQ', icon: 'question' },
    ],
  },
];

/** The phone tab for a route. Each route belongs to exactly one tab. */
export function mobileTabFromPath(pathname) {
  if (pathname === ROUTES.home) return 'today';
  if (pathname.startsWith(ROUTES.babyBook) || pathname.startsWith('/book/')) return 'book';
  if (pathname.startsWith(ROUTES.community)) return 'community';
  if (
    pathname === ROUTES.baby
    || pathname.startsWith('/month/')
    || pathname === ROUTES.milestones
    || pathname.startsWith(ROUTES.essentials)
    || pathname.startsWith(ROUTES.shopping)
    || pathname.startsWith(ROUTES.travel)
    || pathname.startsWith(ROUTES.vaccination)
  ) return 'baby';
  return 'more';
}

/** Premium upsell — rendered as a distinct CTA button, not a plain nav link. */
export const PREMIUM_NAV = { key: 'premium', to: ROUTES.premium, label: 'Plus', icon: 'sparkles' };

/**
 * Mobile header “You” menu — auth links stay out of the five-tab bottom bar.
 * @type {{ guest: { key: string, to: string, label: string }[], member: { key: string, to: string, label: string }[] }}
 */
export const MOBILE_USER_MENU = {
  guest: [
    { key: 'login', to: ROUTES.login, label: 'Sign in' },
    { key: 'premium', to: PREMIUM_NAV.to, label: PREMIUM_NAV.label },
  ],
  member: [
    { key: 'account', to: ROUTES.account, label: 'Profile & account' },
    { key: 'premium', to: PREMIUM_NAV.to, label: PREMIUM_NAV.label },
  ],
};

/**
 * Grouped footer columns (data-driven). E-E-A-T / trust surface for a YMYL site.
 * A link with `href` goes to one of our other sites (the book studio, the gift shop).
 * @type {{ heading: string, links: { to?: string, href?: string, label: string }[] }[]}
 */
export const FOOTER_SECTIONS = [
  {
    heading: 'Explore',
    links: [
      { to: ROUTES.baby, label: 'My Baby' },
      { to: ROUTES.momCare, label: 'My Care' },
      { to: ROUTES.essentials, label: 'Essentials' },
      { to: ROUTES.travel, label: 'Travel' },
      { to: ROUTES.communityTab('feed'), label: 'Community' },
      { to: ROUTES.progress, label: 'Progress' },
      { to: ROUTES.babyBook, label: 'Album' },
      { href: `${ALBUM_SITE_URL}/`, label: 'Album studio' },
      { href: `${GIFTS_SITE_URL}/`, label: 'Gift boxes' },
    ],
  },
  {
    heading: 'Learn',
    links: [
      { to: ROUTES.guides, label: 'Guides & Articles' },
      { to: ROUTES.guide('baby-monthly-milestones'), label: 'Baby Monthly Milestones' },
      { to: ROUTES.guide('vaccination-tracker-india'), label: 'Vaccination Tracker India' },
      { to: ROUTES.guide('diy-baby-activities'), label: 'DIY Baby Activities' },
      { to: ROUTES.guide('starting-solids-guide'), label: 'Starting Solids' },
      { to: ROUTES.guide('newborn-dos-and-donts'), label: 'Newborn Dos & Don’ts' },
      { to: ROUTES.guide('nursery-rhymes-for-babies'), label: 'Nursery Rhymes' },
      { to: ROUTES.guide('indian-baby-food-recipes'), label: 'Indian Baby Food Recipes' },
      { to: ROUTES.milestoneCardsTool, label: 'Milestone Photo Cards' },
      { to: ROUTES.guide('first-year-vaccination-schedule'), label: 'Vaccination Guide' },
      { to: ROUTES.faq, label: 'FAQ' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { to: ROUTES.about, label: 'About Us' },
      { to: ROUTES.editorialPolicy, label: 'How We Research' },
      { to: ROUTES.reviewers, label: 'Medical Reviewers' },
      { to: ROUTES.sources, label: 'Sources & Citations' },
      { to: ROUTES.contact, label: 'Contact' },
      { to: ROUTES.feedback, label: 'Feedback' },
      { to: ROUTES.premium, label: 'Pricing' },
    ],
  },
  {
    heading: 'Legal & Trust',
    links: [
      { to: ROUTES.privacy, label: 'Privacy Policy' },
      { to: ROUTES.terms, label: 'Terms of Service' },
      { to: ROUTES.cookies, label: 'Cookie Policy' },
      { to: ROUTES.medicalDisclaimer, label: 'Medical Disclaimer' },
      { to: ROUTES.accessibility, label: 'Accessibility' },
    ],
  },
];

/** Daily screens: one trust line on a phone, full footer from 769px. */
const COMPACT_FOOTER_EXACT = new Set([
  ROUTES.home,
  ROUTES.baby,
  ROUTES.milestones,
  ROUTES.momCare,
  ROUTES.essentials,
  ROUTES.shopping,
  ROUTES.travel,
  ROUTES.vaccination,
  ROUTES.progress,
  ROUTES.feedback,
  ROUTES.milestoneCardsTool,
  ROUTES.newsletterUnsubscribe,
  ROUTES.login,
  ROUTES.signup,
  ROUTES.verifyEmail,
  ROUTES.account,
]);

const COMPACT_FOOTER_PREFIXES = ['/month/', '/community', '/story/preview'];

/**
 * Which footer a route gets.
 * `none` — admin and the baby book.
 * `compact` — product screens. One line at ≤768px; full footer from 769px.
 * `full` — guides, company, legal, Plus, sources, and unknown paths (404).
 * @param {string} pathname
 * @returns {'none' | 'compact' | 'full'}
 */
export function footerMode(pathname) {
  const path = pathname || '/';
  if (
    path.startsWith('/admin')
    || path.startsWith('/baby/book')
    || path.startsWith('/book/voice-invite')
  ) {
    return 'none';
  }
  if (COMPACT_FOOTER_EXACT.has(path)) return 'compact';
  if (COMPACT_FOOTER_PREFIXES.some((prefix) => path.startsWith(prefix))) return 'compact';
  return 'full';
}

/** @param {string} pathname */
export function navSectionFromPath(pathname) {
  if (pathname === ROUTES.home) return 'today';
  if (pathname.startsWith(ROUTES.babyBook) || pathname.startsWith('/book/')) return 'book';
  if (
    pathname.startsWith('/month/')
    || pathname.startsWith('/baby')
    || pathname === ROUTES.milestones
    || pathname.startsWith('/essentials')
    || pathname.startsWith('/shopping')
    || pathname.startsWith('/travel')
    || pathname.startsWith('/vaccination')
  ) {
    return 'baby';
  }
  if (pathname.startsWith('/mom-care')) return 'momCare';
  if (pathname.startsWith('/community')) return 'community';
  if (pathname.startsWith('/guides')) return 'guides';
  if (pathname.startsWith('/progress')) return 'progress';
  if (pathname.startsWith('/sources')) return 'sources';
  if (pathname.startsWith('/pricing') || pathname.startsWith('/premium')) return 'premium';
  return '';
}
