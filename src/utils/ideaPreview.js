import { bookSampleFor } from './bookSamples.js';

/**
 * The small drawn preview of a special page: which layout it uses, and which
 * pictures go in it.
 *
 * A parent's own photos fill it once they have enough for that layout.
 * Until then it shows the project's own pictures, and says so: the card is
 * tagged "Sample". Own photos and samples are never mixed in one preview.
 */

/** layout: how the page is drawn. slots: how many pictures it shows. months: which sample pictures stand in. */
export const IDEA_PREVIEWS = {
  sameSpotSeries: { layout: 'series', slots: 6, months: [1, 3, 5, 7, 9, 12] },
  growthChart: { layout: 'chart', slots: 1, months: [6] },
  festivalFirsts: { layout: 'feature', slots: 1, months: [12] },
  littleHandsFeet: { layout: 'quad', slots: 4, months: [1, 3, 5, 7] },
  firstTastes: { layout: 'trio', slots: 3, months: [6, 8, 12] },
  alphabetOfYou: { layout: 'alphabet', slots: 1, months: [2] },
  thenAndNow: { layout: 'pair', slots: 2, months: [2, 11] },
  familyConstellation: { layout: 'orbit', slots: 4, months: [3, 2, 9, 11] },
  sleepGallery: { layout: 'night', slots: 6, months: [1, 2, 3, 4, 5, 7] },
  letterAt18: { layout: 'letter', slots: 0, months: [] },
};

const FALLBACK = { layout: 'quad', slots: 4, months: [2, 5, 8, 11] };

/**
 * @param {string} ideaId
 * @param {Array<{ id: string, dataUrl?: string, month?: number|null }>} photos the parent's photos
 * @returns {{ layout: string, pictures: Array<{ src: string, label: string }>, sample: boolean }}
 */
export function ideaPreview(ideaId, photos = []) {
  const { layout, slots, months } = IDEA_PREVIEWS[ideaId] || FALLBACK;
  if (slots === 0) return { layout, pictures: [], sample: false };

  const own = (photos || []).filter((photo) => photo?.dataUrl);
  if (own.length >= slots) {
    // Spread across the album, oldest month first, so a series reads as growth.
    const ordered = [...own].sort((a, b) => (a.month ?? 99) - (b.month ?? 99));
    const step = (ordered.length - 1) / Math.max(slots - 1, 1);
    const pictures = Array.from({ length: slots }, (_, i) => {
      const photo = ordered[slots === 1 ? ordered.length - 1 : Math.round(i * step)];
      return { src: photo.dataUrl, label: photo.month ? String(photo.month) : '' };
    });
    return { layout, pictures, sample: false };
  }

  const pictures = months
    .map((month) => ({ sample: bookSampleFor(month), month }))
    .filter((item) => item.sample)
    .map((item) => ({ src: item.sample.thumb, label: String(item.month) }));
  return { layout, pictures, sample: true };
}

/** "Makes a page of just hands and feet." reads as "A page of just hands and feet." on a card. */
export function ideaLine(makes) {
  const text = String(makes || '').trim().replace(/^Makes\s+/i, '');
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

/**
 * What still stands between the parent and this page, in a few words, or
 * nothing when they can start. A count is only mentioned when the parent has
 * some photos but not enough for this page.
 */
export function ideaShortfall({ creationType, albumCount = 0, min } = {}) {
  if (creationType === 'text-based' || creationType === 'milestone-based') return '';
  const have = Number(albumCount) || 0;
  const need = Number(min) || 1;
  if (have >= need) return '';
  // With no photos at all the screen says so once, at the top; a card does not repeat it.
  if (have === 0) return '';
  const more = need - have;
  return `Needs ${more} more ${more === 1 ? 'photo' : 'photos'}`;
}
