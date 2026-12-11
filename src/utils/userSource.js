/**
 * Words for "where did this user come from" (20261212120000_platform_members.sql).
 *
 * One account works on Yarn Trails and on Lullabook. Each site keeps, once, the
 * site a user came from and the way in. These turn those values into what the
 * admin screens show.
 */

export const SITE_LABELS = {
  yarntrails: 'Yarn Trails',
  lullabook: 'Lullabook',
};

/** Ways in to Yarn Trails (`profiles.came_via`). */
export const YARNTRAILS_VIA_LABELS = {
  signup: 'sign-up',
  lullabook_link: 'link from Lullabook',
  direct: 'opened it directly',
  existing: 'before 12 Dec 2026',
};

/** Ways in to Lullabook (`lullabook.members.came_via`). */
export const LULLABOOK_VIA_LABELS = {
  baby_book_print: 'sent a baby book',
  continue_with_yarn_trails: '“Continue with Yarn Trails”',
  shared_sign_in: 'already signed in',
  signup: 'sign-up',
  sign_in: 'sign-in',
  device_profile: 'older device profile',
};

export const siteLabel = (site) => SITE_LABELS[site] || '—';

/** "Yarn Trails · sign-up", "Lullabook · link from Lullabook", "Lullabook · not opened Yarn Trails yet". */
export function cameFromLabel(row) {
  if (!row?.came_from) return '—';
  const site = siteLabel(row.came_from);
  if (!row.joined_at) return `${site} · not opened Yarn Trails yet`;
  const via = YARNTRAILS_VIA_LABELS[row.came_via];
  return via ? `${site} · ${via}` : site;
}

/** The way in to Lullabook, or '' for someone who has not used it. */
export function lullabookViaLabel(row) {
  if (!row?.lullabook_joined_at) return '';
  return LULLABOOK_VIA_LABELS[row.lullabook_came_via] || '';
}

export const USER_SOURCE_FILTERS = [
  { value: 'all', label: 'All accounts' },
  { value: 'yarntrails_only', label: 'Yarn Trails only' },
  { value: 'uses_lullabook', label: 'Uses Lullabook' },
  { value: 'started_at_lullabook', label: 'Started at Lullabook' },
];

/** Whether a row of admin_list_users belongs under a filter. */
export function matchesSourceFilter(row, filter) {
  switch (filter) {
    case 'yarntrails_only':
      return row.created_on !== 'lullabook' && !row.lullabook_joined_at;
    case 'uses_lullabook':
      return Boolean(row.lullabook_joined_at);
    case 'started_at_lullabook':
      return row.created_on === 'lullabook';
    default:
      return true;
  }
}

/** True when the list came from a database that has the source columns. */
export const hasSourceColumns = (rows) => rows.some((row) => row.came_from !== undefined);
