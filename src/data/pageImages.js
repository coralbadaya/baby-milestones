/** Editorial hero images — see docs/imagery-system.md */

/** Widths made by scripts/optimize-hero-images.mjs. */
export const HERO_WIDTHS = [640, 1024, 1536];
export const HERO_SIZE = { width: 1536, height: 1024 };

/**
 * AVIF and WebP `srcset`s for a hero JPEG (`/images/heroes/home.jpg`), or [] for
 * any other image. The JPEG stays as the fallback `src`.
 */
export function heroSources(src) {
  const match = /^\/images\/heroes\/([a-z-]+)\.jpg$/.exec(src || '');
  if (!match) return [];
  const set = (ext) => HERO_WIDTHS.map((w) => `/images/heroes/${match[1]}-${w}.${ext} ${w}w`).join(', ');
  return [
    { type: 'image/avif', srcSet: set('avif') },
    { type: 'image/webp', srcSet: set('webp') },
  ];
}

export const pageImages = {
  home: {
    src: '/images/heroes/home.jpg',
    alt: 'A mother holding her newborn in warm golden light at home',
    fallbackGradient: 'linear-gradient(160deg, #FFD5C2 0%, #E8E0F0 50%, #D6E9F8 100%)',
    objectPosition: '65% 30%',
    splitSafe: 'Subject right-of-center — crop left for copy column',
  },
  baby: {
    src: '/images/heroes/baby.jpg',
    alt: 'Baby doing tummy time on a soft cream blanket in natural light',
    fallbackGradient: 'linear-gradient(145deg, #D6E9F8 0%, #D4ECD9 100%)',
    objectPosition: '60% 40%',
    splitSafe: 'Baby centered-right',
  },
  momCare: {
    src: '/images/heroes/mom-care.jpg',
    alt: 'A woman resting peacefully in a calm, spa-like bedroom',
    fallbackGradient: 'linear-gradient(145deg, #E8E0F0 0%, #F8D4D8 100%)',
    objectPosition: '70% 35%',
    splitSafe: 'Figure right third',
  },
  essentials: {
    src: '/images/heroes/essentials.jpg',
    alt: 'Premium baby essentials arranged on a marble surface',
    fallbackGradient: 'linear-gradient(145deg, #F5EDE5 0%, #FFD5C2 100%)',
    objectPosition: '55% 45%',
    splitSafe: 'Products spread — center-right',
  },
  community: {
    src: '/images/heroes/community.jpg',
    alt: 'Mothers sharing conversation over coffee in a bright café',
    fallbackGradient: 'linear-gradient(145deg, #FFD5C2 0%, #F8ECC0 100%)',
    objectPosition: '62% 35%',
    splitSafe: 'Group right-of-center',
  },
  shopping: {
    src: '/images/heroes/essentials.jpg',
    alt: 'Curated premium baby products in soft neutral tones',
    fallbackGradient: 'linear-gradient(145deg, #F5EDE5 0%, #FFD5C2 100%)',
    objectPosition: '55% 45%',
  },
  travel: {
    src: '/images/heroes/essentials.jpg',
    alt: 'Travel-ready baby essentials in an elegant setting',
    fallbackGradient: 'linear-gradient(145deg, #D6E9F8 0%, #F5EDE5 100%)',
    objectPosition: '50% 40%',
  },
  vaccination: {
    src: '/images/heroes/baby.jpg',
    alt: 'Calm wellness moment for baby health',
    fallbackGradient: 'linear-gradient(145deg, #D4ECD9 0%, #D6E9F8 100%)',
    objectPosition: '60% 40%',
  },
  premium: {
    src: '/images/heroes/home.jpg',
    alt: 'Intimate mother and baby moment in warm light',
    fallbackGradient: 'linear-gradient(160deg, #FFD5C2 0%, #E8E0F0 100%)',
    objectPosition: '65% 30%',
  },
};
