/**
 * Builders for JSON-LD structured data (schema.org). Keep these pure so they
 * can be rendered via <StructuredData /> or prerendered into HTML.
 */
import {
  ALBUM_NAME,
  ALBUM_SITE_URL,
  BRAND_ALTERNATE_NAMES,
  BRAND_DESCRIPTION,
  BRAND_NAME,
  BRAND_TAGLINE,
  CONTACT_EMAIL,
  CONTACT_PHONE,
  FOUNDER_NAME,
  GIFTS_NAME,
  GIFTS_SITE_URL,
  HOME_COUNTRY,
  LOGO_URL,
  SEO_DEFAULT_DESCRIPTION,
  SITE_URL,
  SOCIAL_LINKS,
  isLiveSocialUrl,
} from '../constants/brand.js';
import { buildCanonicalUrl } from '../seo/urls.js';
import { stripGuideMarks } from './guideRichText.js';

const MEDICAL_CATEGORIES = new Set(['Baby Development', 'Mom Care', 'Health & Safety']);

function isPendingAttribution(value) {
  return !value || /^pending/i.test(String(value).trim());
}

/** Profiles elsewhere that are really ours. Placeholders are left out, so nothing points at a stranger. */
export function liveSocialUrls(links = SOCIAL_LINKS) {
  return links.map((link) => link.url).filter(isLiveSocialUrl);
}

export function organizationSchema() {
  const sameAs = liveSocialUrls();
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: BRAND_NAME,
    alternateName: [...BRAND_ALTERNATE_NAMES],
    url: `${SITE_URL}/`,
    logo: { '@type': 'ImageObject', url: LOGO_URL },
    slogan: BRAND_TAGLINE,
    // Says what the brand is. The name alone reads as a knitting shop.
    description: BRAND_DESCRIPTION,
    areaServed: 'IN',
    // Who is behind it and how to reach them: an assistant asked "is this site genuine?" looks for both.
    founder: { '@type': 'Person', name: FOUNDER_NAME, url: `${SITE_URL}/about` },
    email: CONTACT_EMAIL,
    telephone: CONTACT_PHONE,
    // The country only: no street address is published.
    address: { '@type': 'PostalAddress', addressCountry: HOME_COUNTRY },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: CONTACT_EMAIL,
      telephone: CONTACT_PHONE,
      url: `${SITE_URL}/contact`,
      areaServed: 'IN',
      availableLanguage: 'en',
    },
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: BRAND_NAME,
    alternateName: [...BRAND_ALTERNATE_NAMES],
    description: SEO_DEFAULT_DESCRIPTION,
    inLanguage: 'en-IN',
    publisher: { '@id': `${SITE_URL}/#organization` },
    // The album studio and the gift shop are sites of their own, under the same organization.
    hasPart: [
      { '@type': 'WebSite', '@id': `${ALBUM_SITE_URL}/#website`, url: `${ALBUM_SITE_URL}/`, name: ALBUM_NAME },
      { '@type': 'WebSite', '@id': `${GIFTS_SITE_URL}/#website`, url: `${GIFTS_SITE_URL}/`, name: GIFTS_NAME },
    ],
  };
}

export function webApplicationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: BRAND_NAME,
    alternateName: [...BRAND_ALTERNATE_NAMES],
    url: `${SITE_URL}/`,
    applicationCategory: 'HealthApplication',
    operatingSystem: 'Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    publisher: { '@id': `${SITE_URL}/#organization` },
  };
}

export function homepageGraph() {
  return {
    '@context': 'https://schema.org',
    '@graph': [organizationSchema(), websiteSchema(), webApplicationSchema()],
  };
}

/**
 * @param {import('../data/guides').Guide} guide
 * @param {string} pathname
 */
export function articleSchema(guide, pathname) {
  const medical = MEDICAL_CATEGORIES.has(guide.category);
  const schema = {
    '@context': 'https://schema.org',
    '@type': medical ? 'MedicalWebPage' : 'Article',
    headline: guide.title,
    description: guide.description,
    url: buildCanonicalUrl(pathname),
    mainEntityOfPage: buildCanonicalUrl(pathname),
    inLanguage: 'en-IN',
    author: { '@type': 'Organization', name: guide.author || BRAND_NAME },
    publisher: {
      '@type': 'Organization',
      name: BRAND_NAME,
      url: `${SITE_URL}/`,
      logo: { '@type': 'ImageObject', url: LOGO_URL },
    },
  };
  if (guide.updated) schema.dateModified = guide.updated;
  if (!isPendingAttribution(guide.reviewedBy)) {
    schema.reviewedBy = { '@type': 'Person', name: guide.reviewedBy };
  }
  return schema;
}

/** @param {{ q: string, a: string }[]} faqs */
export function faqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: stripGuideMarks(f.a) },
    })),
  };
}

/** @param {{ name: string, path: string }[]} crumbs */
export function breadcrumbSchema(crumbs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: buildCanonicalUrl(c.path),
    })),
  };
}
