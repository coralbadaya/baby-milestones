import { BOOK_STORY_MONTH_MAX, BOOK_STORY_MONTH_MIN, clampBookMonth } from './bookStoryMonth.js';

/**
 * The baby book's home: what each first-year month holds, and the one thing
 * to do next. Pure functions, so the screen never invents an age or a count.
 */

const MONTHS = Array.from(
  { length: BOOK_STORY_MONTH_MAX - BOOK_STORY_MONTH_MIN + 1 },
  (_, i) => BOOK_STORY_MONTH_MIN + i,
);

/**
 * The baby's month of life as a whole number from 1, or null with no birth date.
 * @param {unknown} currentMonth result of `monthFromBirthDate` (1 to 36, or null)
 * @returns {number|null}
 */
export function bookAge(currentMonth) {
  if (currentMonth == null || currentMonth === '') return null;
  const n = Number(currentMonth);
  if (!Number.isFinite(n) || n < 1) return null;
  return Math.trunc(n);
}

/**
 * The first-year month the book is working on: the baby's month, capped at 12.
 * Null with no birth date.
 * @param {unknown} currentMonth
 * @returns {number|null}
 */
export function bookMonthNow(currentMonth) {
  const age = bookAge(currentMonth);
  return age == null ? null : Math.min(BOOK_STORY_MONTH_MAX, age);
}

/** Photos that were added to one first-year month, newest first as stored. */
export function photosForMonth(photos, month) {
  const wanted = clampBookMonth(month);
  if (wanted == null) return [];
  return (photos || []).filter((photo) => clampBookMonth(photo?.photo_month) === wanted);
}

/**
 * One entry per first-year month.
 *
 * @param {{
 *   photos?: Array<{ photo_month?: number, data_url?: string }>,
 *   stories?: Array<{ story_month?: number }>,
 *   currentMonth?: number|null,
 * }} input
 * @returns {Array<{
 *   month: number,
 *   photoCount: number,
 *   thumb: string|null,
 *   hasStory: boolean,
 *   started: boolean,
 *   isCurrent: boolean,
 *   isFuture: boolean,
 * }>}
 */
export function bookMonthStates({ photos = [], stories = [], currentMonth = null } = {}) {
  const age = bookAge(currentMonth);
  const withStory = new Set(
    (stories || []).map((story) => clampBookMonth(story?.story_month)).filter((m) => m != null),
  );

  return MONTHS.map((month) => {
    const mine = photosForMonth(photos, month);
    const thumb = mine.find((photo) => photo?.data_url)?.data_url || null;
    const hasStory = withStory.has(month);
    return {
      month,
      photoCount: mine.length,
      thumb,
      hasStory,
      started: mine.length > 0 || hasStory,
      // "Now" only while the baby is inside the first year. After it, every month is past.
      isCurrent: age != null && age <= BOOK_STORY_MONTH_MAX && month === age,
      isFuture: age != null && month > age,
    };
  });
}

/** How many months have a photo or a story. */
export function bookStartedCount(states) {
  return (states || []).filter((state) => state.started).length;
}

/**
 * The one next step for the book's home.
 *
 * @param {{ hasBirthDate: boolean, states: ReturnType<typeof bookMonthStates>, currentMonth?: number|null }} input
 * @returns {{ kind: 'birth-date' }
 *   | { kind: 'photos', month: number }
 *   | { kind: 'story', month: number }
 *   | { kind: 'read', month: number }}
 */
export function bookNextStep({ hasBirthDate, states, currentMonth = null }) {
  const month = bookMonthNow(currentMonth);
  if (!hasBirthDate || month == null) return { kind: 'birth-date' };

  const state = (states || []).find((item) => item.month === month);
  if (!state || state.photoCount === 0) return { kind: 'photos', month };
  if (!state.hasStory) return { kind: 'story', month };
  return { kind: 'read', month };
}

/** "2 photos · your story", for a month's card or its spoken label. A month without its own story shows the sample. */
export function monthSummary(state) {
  if (!state) return '';
  const photos = state.photoCount === 0
    ? 'No photos yet'
    : `${state.photoCount} ${state.photoCount === 1 ? 'photo' : 'photos'}`;
  const story = state.hasStory ? 'your story' : 'sample story';
  return `${photos} · ${story}`;
}

/** The tabs of the book's home, in the order they sit. */
export const BOOK_HOME_VIEWS = ['print', 'months', 'more'];

/**
 * The tab the book's home opens on when the address names none: Print once
 * the book has something in it, the months (which say how to begin) while it
 * has nothing. Unknown until the photos and stories have loaded, so an empty
 * list that is only "not loaded yet" is not mistaken for an empty book.
 * @param {{ loaded: boolean, states: { started?: boolean }[] }} book
 * @returns {'print'|'months'|null}
 */
export function bookHomeOpensOn({ loaded, states = [] }) {
  if (!loaded) return null;
  return states.some((state) => state.started) ? 'print' : 'months';
}

/**
 * What `?view=` should say for a tab: nothing for the one the book opens on,
 * its name for the others, so every tab can be reached and linked to.
 * @param {string} view
 * @param {'print'|'months'|null} opensOn
 * @returns {string|null}
 */
export function bookHomeViewParam(view, opensOn) {
  return view === (opensOn || 'print') ? null : view;
}
