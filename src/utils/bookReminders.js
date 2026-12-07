import { describeAge, monthFromBirthDate, parseIsoDate, todayParts } from './birthDate';
import { babyFirstName } from './babyName';

/**
 * Home reminder for the month the baby is in now.
 * A 6-month-old is asked to write month 6, the chapter that has started.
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

  const birth = parseIsoDate(birthDate);
  const ageMonth = monthFromBirthDate(birthDate, now);
  if (!birth || !ageMonth) {
    return {
      message: 'Add a birth date on Today so we know which month\'s story to write.',
      monthTurn: null,
      dayName: null,
    };
  }

  const storyMonth = Math.min(12, ageMonth);
  const name = babyFirstName(babyName);
  const age = describeAge(birth, todayParts(now));
  const months = (count) => `${count} ${count === 1 ? 'month' : 'months'}`;

  if (!age || age.months < 1) {
    return {
      message: `${name} is in the first month. Write month ${storyMonth}'s story.`,
      monthTurn: storyMonth,
      currentMonth: storyMonth,
      dayName: null,
    };
  }

  const turnsToday = now.getDate() === birth.day;
  const message = turnsToday
    ? `${name} is ${months(age.months)} today. Write month ${storyMonth}'s story.`
    : `${name} is ${months(age.months)} old. Write month ${storyMonth}'s story.`;

  return {
    message,
    monthTurn: storyMonth,
    currentMonth: storyMonth,
    dayName: null,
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

/**
 * Plain heading for the sealed letter. Uses the child's name when we have one.
 * @param {string} [babyName]
 * @param {string} [birthDate]
 */
export function letterBirthdayLine(babyName, birthDate) {
  const year = getTimeCapsuleUnlockYear(birthDate);
  const first = babyFirstName(babyName);
  if (!first || first === 'Your little one' || first === 'Your baby') {
    return `A letter to open on their 18th birthday (${year})`;
  }
  return `A letter to open on ${first}'s 18th birthday (${year})`;
}

export default getMonthlyChapterReminder;
