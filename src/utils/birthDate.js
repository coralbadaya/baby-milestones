/**
 * Calendar helpers for the birth-date picker.
 * A birth date is a calendar day, not an instant, so everything here works on
 * `{ year, month, day }` parts (month is 0-11) and never on timestamps.
 */

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const MONTH_SHORT = MONTH_NAMES.map((name) => name.slice(0, 3));

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** @typedef {{ year: number, month: number, day: number }} DateParts */

/** @returns {DateParts} */
export function todayParts(now = new Date()) {
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
}

/**
 * @param {string | null | undefined} value `YYYY-MM-DD`
 * @returns {DateParts | null}
 */
export function parseIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!match) return null;
  const parts = { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]) };
  if (parts.month < 0 || parts.month > 11) return null;
  if (parts.day < 1 || parts.day > daysInMonth(parts.year, parts.month)) return null;
  return parts;
}

/** @param {DateParts} parts */
export function toIsoDate({ year, month, day }) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

/** -1 when a is earlier than b, 1 when later, 0 when the same day. */
export function compareDates(a, b) {
  const left = a.year * 10000 + a.month * 100 + a.day;
  const right = b.year * 10000 + b.month * 100 + b.day;
  return Math.sign(left - right);
}

/** Move a date by whole days, across month and year ends. */
export function addDays(parts, count) {
  return todayParts(new Date(parts.year, parts.month, parts.day + count));
}

/**
 * Weeks of a month, Sunday first. Cells outside the month are null.
 * @returns {(number | null)[][]}
 */
export function buildMonthGrid(year, month) {
  const lead = new Date(year, month, 1).getDay();
  const total = daysInMonth(year, month);
  const cells = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: total }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** @param {DateParts} parts */
export function weekdayName(parts) {
  return WEEKDAY_NAMES[new Date(parts.year, parts.month, parts.day).getDay()];
}

/** "Wednesday, 10 June 2026" */
export function formatLongDate(parts) {
  return `${weekdayName(parts)}, ${parts.day} ${MONTH_NAMES[parts.month]} ${parts.year}`;
}

/** "10 Jun 2026" */
export function formatShortDate(parts) {
  return `${parts.day} ${MONTH_SHORT[parts.month]} ${parts.year}`;
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

/**
 * Completed months and leftover days between a birth date and today.
 * @returns {{ months: number, days: number, label: string } | null} null for a date after today
 */
export function describeAge(birth, today) {
  if (compareDates(birth, today) > 0) return null;

  let months = (today.year - birth.year) * 12 + (today.month - birth.month);
  let days = today.day - birth.day;
  if (days < 0) {
    months -= 1;
    // Borrow the length of the month before today's.
    days += daysInMonth(today.month === 0 ? today.year - 1 : today.year, (today.month + 11) % 12);
  }

  let label;
  if (months === 0 && days === 0) label = 'Born today';
  else if (months === 0) label = `${plural(days, 'day')} old`;
  else if (months < 24) label = `${plural(months, 'month')}${days ? `, ${plural(days, 'day')}` : ''} old`;
  else {
    const years = Math.floor(months / 12);
    const rest = months % 12;
    label = `${plural(years, 'year')}${rest ? `, ${plural(rest, 'month')}` : ''} old`;
  }

  return { months, days, label };
}

/**
 * The month page that matches this baby: completed months of age, 1 to 36.
 * Month N's content describes a baby N months old ("Month 6: Half Birthday!",
 * "Month 12: Happy First Birthday!"), so a 6-month-old opens Month 6. A baby
 * under a month old opens Month 1. This is the one month rule for every page.
 */
export function monthOfLife(birth, today) {
  const age = describeAge(birth, today);
  if (!age) return null;
  return Math.max(1, Math.min(36, age.months));
}

/** `monthOfLife` for a `YYYY-MM-DD` string. Null with no valid date. A date after today gives Month 1. */
export function monthFromBirthDate(value, now = new Date()) {
  const birth = parseIsoDate(value);
  if (!birth) return null;
  const today = todayParts(now);
  if (compareDates(birth, today) > 0) return 1;
  return monthOfLife(birth, today);
}

/** Week 1–4 inside the current month page: days since the last monthly birthday. */
export function weekInMonth(value, now = new Date()) {
  const birth = parseIsoDate(value);
  if (!birth) return null;
  const age = describeAge(birth, todayParts(now));
  if (!age) return 1;
  return Math.max(1, Math.min(4, Math.floor(age.days / 7) + 1));
}

/** The length of an average month in days; vaccine schedules count in these. */
export const DAYS_PER_MONTH = 30.4375;

/**
 * Exact age in months (6 weeks is about 1.4), for comparing with vaccine due
 * months such as 1.5 for "6 weeks". Null with no valid date; 0 before birth.
 */
export function ageInMonthsExact(value, now = new Date()) {
  const birth = parseIsoDate(value);
  if (!birth) return null;
  const start = Date.UTC(birth.year, birth.month, birth.day);
  const today = todayParts(now);
  const end = Date.UTC(today.year, today.month, today.day);
  return Math.max(0, (end - start) / 86400000 / DAYS_PER_MONTH);
}
