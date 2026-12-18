import { ALBUM_SITE_URL, GIFTS_SITE_URL, SITE_URL } from './brand.js';

/**
 * The three Yarn Trails sites, in the order the header's site menu lists them.
 * The studio repo keeps the same list, in the same words, in src/lib/sites.ts
 * (YARN_TRAILS_SITES): change both.
 */
export const YARN_TRAILS_SITES = [
  { key: 'yarntrails', name: 'Yarn Trails', line: 'Milestones, vaccines and guides, month by month', url: `${SITE_URL}/`, icon: 'baby' },
  { key: 'album', name: 'Album', line: 'Your baby’s album, made in minutes, printed to keep', url: `${ALBUM_SITE_URL}/`, icon: 'books' },
  { key: 'gifts', name: 'Gifts', line: 'Keepsake gift boxes with the album, a toy and a card', url: `${GIFTS_SITE_URL}/`, icon: 'gift' },
];
