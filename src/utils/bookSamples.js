import { JOURNEY_MONTH_IMAGES } from '../data/journeyMonthImages.js';
import { BOOK_STORY_MONTH_MAX, clampBookMonth } from './bookStoryMonth.js';
import { photosForMonth } from './bookProgress.js';

/**
 * Which picture a month of the baby book shows.
 *
 * A parent's own photo always wins. Until there is one, a month the baby has
 * reached shows the project's own picture of that month, marked as a sample.
 * A sample is never saved, and never enters the Flipbook or a download.
 */

const pad = (month) => String(month).padStart(2, '0');

/**
 * The sample picture for a first-year month, in the two sizes the book uses.
 * @returns {{ thumb: string, cover: string, alt: string } | null}
 */
export function bookSampleFor(month) {
  const m = clampBookMonth(month);
  const still = m == null ? null : JOURNEY_MONTH_IMAGES[m];
  if (!still) return null;
  return {
    thumb: `/images/journey/book/month-${pad(m)}-320.webp`,
    cover: `/images/journey/book/month-${pad(m)}-640.webp`,
    alt: still.alt,
  };
}

const when = (photo) => Date.parse(photo?.captured_at || photo?.created_at || '') || 0;

/**
 * A month's own photos in the order the book shows them: the chosen cover
 * first, then the newest. Photos with nothing to show are left out.
 */
export function monthPhotos(photos, month) {
  return photosForMonth(photos, month)
    .filter((photo) => photo?.data_url)
    .map((photo, index) => ({ photo, index }))
    .sort((a, b) => (
      Number(Boolean(b.photo.is_cover)) - Number(Boolean(a.photo.is_cover))
      || when(b.photo) - when(a.photo)
      || a.index - b.index
    ))
    .map(({ photo }) => photo);
}

/** The photo on a month's cover: the one chosen, or the newest. Null with none. */
export function monthCover(photos, month) {
  return monthPhotos(photos, month)[0] || null;
}

/**
 * The photo on the cover of the whole book: the cover of the month the baby
 * is in, else of the latest month that has a photo. Always the parent's own.
 */
export function bookCoverPhoto(photos, currentMonth = null) {
  const age = Number(currentMonth);
  const now = Number.isFinite(age) && age >= 1 ? Math.min(Math.trunc(age), BOOK_STORY_MONTH_MAX) : null;
  const months = [now];
  for (let month = BOOK_STORY_MONTH_MAX; month >= 1; month -= 1) months.push(month);
  for (const month of months) {
    const own = month == null ? null : monthCover(photos, month);
    if (own) return own;
  }
  return null;
}

/** What a photo is called when the parent gave it no caption. */
export function photoAlt(photo, month) {
  const caption = typeof photo?.caption === 'string' ? photo.caption.trim() : '';
  return caption || `Photo from month ${month}`;
}

/**
 * The picture for one month, at tile or cover size.
 *
 * @param {{ month: number, currentMonth?: number|null, photos?: Array<object>, size?: 'thumb'|'cover' }} input
 * @returns {{ src: string, alt: string, sample: boolean } | null} null means "show the number only"
 */
export function monthPicture({ month, currentMonth = null, photos = [], size = 'thumb' } = {}) {
  const m = clampBookMonth(month);
  if (m == null) return null;

  const own = monthCover(photos, m);
  if (own) return { src: own.data_url, alt: photoAlt(own, m), sample: false };

  // A sample stands in only for a month the baby has reached.
  const age = Number(currentMonth);
  if (!Number.isFinite(age) || age < 1 || m > Math.min(age, BOOK_STORY_MONTH_MAX)) return null;

  const sample = bookSampleFor(m);
  return sample ? { src: sample[size] || sample.thumb, alt: sample.alt, sample: true } : null;
}

/** Whether "Use as cover" can be offered: the album must know about covers. */
export function canChooseCover({ signedIn, photos = [] } = {}) {
  if (!signedIn) return true;
  return (photos || []).some((photo) => photo && 'is_cover' in photo);
}

/** The local album after choosing a cover: one cover per month. */
export function withCover(photos, id) {
  const chosen = (photos || []).find((photo) => photo?.id === id);
  if (!chosen) return photos || [];
  const month = clampBookMonth(chosen.photo_month);
  return photos.map((photo) => {
    if (photo.id === id) return { ...photo, is_cover: true };
    if (month != null && clampBookMonth(photo.photo_month) === month && photo.is_cover) {
      return { ...photo, is_cover: false };
    }
    return photo;
  });
}
