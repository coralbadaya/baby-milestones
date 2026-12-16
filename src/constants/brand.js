/** Public brand name and SEO defaults (user-facing). */
export const BRAND_NAME = 'Yarn Trails';

/** Handle, domain slug, and social — no space (pair with spaced display name). */
export const BRAND_SLUG = 'yarntrails';

/**
 * Additional names for schema.org and crawlers (primary name stays {@link BRAND_NAME}).
 * @type {readonly string[]}
 */
export const BRAND_ALTERNATE_NAMES = Object.freeze([
  BRAND_SLUG,
  'YarnTrails',
  'yarntrails.com',
]);

export const BRAND_TAGLINE = 'The art of early motherhood';

/** Short tagline for compact placements (e.g. header lockup). */
export const BRAND_TAGLINE_SHORT = 'early motherhood';

export const SEO_DEFAULT_TITLE = `Baby milestones and vaccines | ${BRAND_NAME}`;

export const SEO_DEFAULT_DESCRIPTION =
  'See this month with your baby. Free milestone tracking, an India vaccination schedule, and a private place for memories.';

/** Canonical origin. Always the production hostname — never localhost or staging. */
export const SITE_URL = 'https://yarntrails.com';

/** The album and book studio, and the gift shop: sister sites under the same brand. */
export const ALBUM_NAME = 'Yarn Trails Album';
export const ALBUM_SITE_URL = 'https://book.yarntrails.com';
export const GIFTS_NAME = 'Yarn Trails gift boxes';
export const GIFTS_SITE_URL = 'https://gifts.yarntrails.com';

/**
 * What Yarn Trails is, in one sentence, for search engines and assistants.
 * The name alone reads as a knitting shop; this sentence is on all three sites
 * (the studio keeps the same words in its src/seo/render.ts).
 */
export const BRAND_DESCRIPTION =
  'Yarn Trails is a website for parents in India: baby milestones month by month and an India vaccination schedule at yarntrails.com, a baby album and book studio at book.yarntrails.com, and keepsake gift boxes at gifts.yarntrails.com.';

export const OG_IMAGE = `${SITE_URL}/og-default.png`;

export const LOGO_URL = `${SITE_URL}/icon-512.png`;

export const COMMUNITY_TAGLINE = 'Milestones, recipes, and tips shared by mothers';

export const SHARE_SUFFIX = `— ${BRAND_NAME}`;

/** Contact email (update to the production inbox before launch). */
export const CONTACT_EMAIL = 'hello@yarntrails.com';

/** The founder's name, as given for publication. */
export const FOUNDER_NAME = 'Coral Badaya';

/** Where Yarn Trails is run from: ISO code for structured data, the name for people. */
export const HOME_COUNTRY = 'IN';
export const HOME_COUNTRY_NAME = 'India';

/** One number for calls and for WhatsApp: as dialled, as printed, and as a WhatsApp link. */
export const CONTACT_PHONE = '+916377277320';
export const CONTACT_PHONE_DISPLAY = '+91 63772 77320';
export const WHATSAPP_URL = 'https://wa.me/916377277320';

/**
 * The brand's handle on social sites. `yarntrails` itself belongs to other
 * people there (crochet accounts on YouTube, Pinterest and Instagram), so it
 * must never be linked or named as ours.
 */
export const SOCIAL_HANDLE = 'yarntrailshq';

/**
 * The brand's account on X, without the @. Empty until that account exists:
 * pages then carry no `twitter:site`, and so credit nobody else's account.
 */
export const X_HANDLE = '';

/** A social profile that has no live page yet. */
export const SOCIAL_PLACEHOLDER_URL = '#';

/**
 * Social profile URLs. Each stays `#` until its handle is secured and live,
 * so the icons never send a parent to somebody else's account.
 * @type {{ key: string, label: string, icon: string, url: string }[]}
 */
export const SOCIAL_LINKS = [
  { key: 'instagram', label: 'Instagram', icon: 'instagram', url: `https://www.instagram.com/${SOCIAL_HANDLE}/` },
  { key: 'tiktok', label: 'TikTok', icon: 'tiktok', url: SOCIAL_PLACEHOLDER_URL },
  { key: 'pinterest', label: 'Pinterest', icon: 'pinterest', url: `https://www.pinterest.com/${SOCIAL_HANDLE}/` },
  { key: 'youtube', label: 'YouTube', icon: 'youtube', url: `https://www.youtube.com/@${SOCIAL_HANDLE}` },
];

/** @param {string} url */
export function isLiveSocialUrl(url) {
  return /^https?:\/\//.test(url || '');
}

/** Legal entity name for structured data / copyright. */
export const LEGAL_ENTITY = BRAND_NAME;
