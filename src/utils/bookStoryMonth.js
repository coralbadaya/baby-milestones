/** First-year story chapters are months 1–12. */

export const BOOK_STORY_MONTH_MIN = 1;
export const BOOK_STORY_MONTH_MAX = 12;
export const BOOK_STORY_MONTH_FALLBACK = 6;

/**
 * @param {unknown} value
 * @returns {number|null} integer 1–12, or null when missing or out of range
 */
export function clampBookMonth(value) {
  if (value == null || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  const month = Math.trunc(n);
  if (month < BOOK_STORY_MONTH_MIN || month > BOOK_STORY_MONTH_MAX) return null;
  return month;
}

/**
 * Default Stories chapter: the baby’s current month, capped to the first year.
 * Missing age uses Month 6, matching the book shell fallback.
 * @param {unknown} currentMonth
 * @returns {number}
 */
export function defaultBookStoryMonth(currentMonth) {
  const age = Number(currentMonth);
  const month = Number.isFinite(age) && age > 0 ? Math.trunc(age) : BOOK_STORY_MONTH_FALLBACK;
  return Math.min(BOOK_STORY_MONTH_MAX, Math.max(BOOK_STORY_MONTH_MIN, month));
}

/**
 * Reminder CTAs can name a month after 12; Stories still writes a first-year chapter.
 * @param {unknown} monthTurn
 * @param {unknown} currentMonth
 * @returns {number}
 */
export function reminderStoryMonth(monthTurn, currentMonth) {
  if (monthTurn == null || monthTurn === '') return defaultBookStoryMonth(currentMonth);
  const n = Number(monthTurn);
  if (!Number.isFinite(n) || n < BOOK_STORY_MONTH_MIN) return defaultBookStoryMonth(currentMonth);
  return Math.min(BOOK_STORY_MONTH_MAX, Math.trunc(n));
}

/**
 * Phone pager starts on the baby’s current first-year month, else Month 12.
 * @param {unknown} currentMonth
 * @returns {number}
 */
export function homePagerStartMonth(currentMonth) {
  return clampBookMonth(currentMonth) ?? BOOK_STORY_MONTH_MAX;
}

/**
 * @param {unknown} month
 * @returns {string}
 */
export function babyBookStoriesPath(month) {
  const n = clampBookMonth(month) ?? defaultBookStoryMonth(month);
  return `/baby/book/stories?month=${n}`;
}

/**
 * Selected Stories month from the query, or the default chapter.
 * @param {unknown} queryMonth
 * @param {unknown} currentMonth
 * @returns {number}
 */
export function resolveBookStoryMonth(queryMonth, currentMonth) {
  return clampBookMonth(queryMonth) ?? defaultBookStoryMonth(currentMonth);
}
