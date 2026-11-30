import { babyFirstName } from './babyName';

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** A birth date is a calendar day, not an instant: read `YYYY-MM-DD` in local time. */
function parseCalendarDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Date(value);
}

/** The same day N months on; a 31st lands on the last day of a shorter month. */
function addMonths(date, count) {
  const target = new Date(date.getFullYear(), date.getMonth() + count, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), lastDay));
  return target;
}

/**
 * Monthly chapter reminder for the baby book: the next month the baby turns, and the day it falls on.
 * @param {string|null} birthDate ISO date string
 * @param {string} [babyName]
 * @param {Date} [now]
 */
export function getMonthlyChapterReminder(birthDate, babyName = 'Your baby', now = new Date()) {
  if (!birthDate) {
    return {
      message: 'Add a birth date on Today so we know which month\'s story to write.',
      monthTurn: null,
      dayName: null,
    };
  }

  const birth = parseCalendarDate(birthDate);
  let completed = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (now.getDate() < birth.getDate()) completed -= 1;
  completed = Math.max(0, completed);

  const name = babyFirstName(babyName);
  const months = (count) => `${count} ${count === 1 ? 'month' : 'months'}`;
  const turnsToday = completed > 0 && now.getDate() === birth.getDate();

  if (turnsToday) {
    return {
      message: `${name} is ${months(completed)} today. Write the story for this month.`,
      monthTurn: completed,
      dayName: DAY_NAMES[now.getDay()],
      currentMonth: completed,
      turnDate: now,
    };
  }

  const monthTurn = completed + 1;
  const turnDate = addMonths(birth, monthTurn);
  const dayName = DAY_NAMES[turnDate.getDay()];

  return {
    message: `${name} turns ${months(monthTurn)} on ${dayName} ${turnDate.getDate()} ${MONTH_NAMES[turnDate.getMonth()]}. Write the story for that month.`,
    monthTurn,
    dayName,
    currentMonth: monthTurn,
    turnDate,
  };
}

/**
 * Unlock year for time capsule (18th birthday).
 * @param {string} birthDate
 */
export function getTimeCapsuleUnlockYear(birthDate) {
  if (!birthDate) return new Date().getFullYear() + 18;
  const birth = new Date(birthDate);
  return birth.getFullYear() + 18;
}

export default getMonthlyChapterReminder;
