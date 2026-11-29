import { describe, expect, it } from 'vitest';
import {
  addDays,
  buildMonthGrid,
  compareDates,
  describeAge,
  formatLongDate,
  formatShortDate,
  ageInMonthsExact,
  monthFromBirthDate,
  monthOfLife,
  parseIsoDate,
  toIsoDate,
  weekInMonth,
} from './birthDate';

const date = (year, month, day) => ({ year, month: month - 1, day });
const TODAY = date(2026, 11, 28);

describe('parseIsoDate / toIsoDate', () => {
  it('round-trips a calendar day', () => {
    expect(parseIsoDate('2026-06-10')).toEqual(date(2026, 6, 10));
    expect(toIsoDate(date(2026, 6, 10))).toBe('2026-06-10');
  });

  it('rejects empty, malformed and impossible dates', () => {
    expect(parseIsoDate('')).toBeNull();
    expect(parseIsoDate('10/06/2026')).toBeNull();
    expect(parseIsoDate('2026-02-30')).toBeNull();
    expect(parseIsoDate('2026-13-01')).toBeNull();
  });
});

describe('buildMonthGrid', () => {
  it('lays out a month in Sunday-first weeks', () => {
    // 1 June 2026 is a Monday.
    const weeks = buildMonthGrid(2026, 5);
    expect(weeks[0]).toEqual([null, 1, 2, 3, 4, 5, 6]);
    expect(weeks.at(-1)).toEqual([28, 29, 30, null, null, null, null]);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
  });

  it('gives February 29 days in a leap year', () => {
    expect(buildMonthGrid(2028, 1).flat().filter(Boolean)).toHaveLength(29);
  });
});

describe('compareDates / addDays', () => {
  it('orders days', () => {
    expect(compareDates(date(2026, 6, 10), TODAY)).toBe(-1);
    expect(compareDates(TODAY, TODAY)).toBe(0);
    expect(compareDates(date(2026, 12, 1), TODAY)).toBe(1);
  });

  it('crosses month and year ends', () => {
    expect(addDays(date(2026, 12, 31), 1)).toEqual(date(2027, 1, 1));
    expect(addDays(date(2026, 3, 1), -1)).toEqual(date(2026, 2, 28));
  });
});

describe('describeAge', () => {
  it('counts completed months and leftover days', () => {
    expect(describeAge(date(2026, 6, 10), TODAY)).toMatchObject({ months: 5, days: 18, label: '5 months, 18 days old' });
  });

  it('borrows from the month before when the day has not come round yet', () => {
    expect(describeAge(date(2026, 10, 31), TODAY)).toMatchObject({ months: 0, days: 28, label: '28 days old' });
  });

  it('speaks plainly at the edges', () => {
    expect(describeAge(TODAY, TODAY).label).toBe('Born today');
    expect(describeAge(date(2026, 11, 27), TODAY).label).toBe('1 day old');
    expect(describeAge(date(2026, 10, 28), TODAY).label).toBe('1 month old');
    expect(describeAge(date(2024, 8, 28), TODAY).label).toBe('2 years, 3 months old');
    expect(describeAge(date(2024, 11, 28), TODAY).label).toBe('2 years old');
  });

  it('has no age for a day after today', () => {
    expect(describeAge(date(2026, 11, 29), TODAY)).toBeNull();
  });
});

describe('monthOfLife', () => {
  it('opens the month page that matches completed months of age', () => {
    expect(monthOfLife(TODAY, TODAY)).toBe(1);
    expect(monthOfLife(date(2026, 6, 10), TODAY)).toBe(5);
    expect(monthOfLife(date(2026, 6, 28), TODAY)).toBe(5);
    expect(monthOfLife(date(2026, 6, 29), TODAY)).toBe(4);
  });

  it('opens Month 6 for a 6-month-old (the Nov 29 review case)', () => {
    expect(monthOfLife(date(2026, 5, 29), date(2026, 11, 29))).toBe(6);
    expect(monthOfLife(date(2026, 5, 28), TODAY)).toBe(6);
  });

  it('opens Month 1 in the first two months and stops at month 36', () => {
    expect(monthOfLife(date(2026, 10, 30), TODAY)).toBe(1);
    expect(monthOfLife(date(2021, 1, 1), TODAY)).toBe(36);
  });
});

describe('monthFromBirthDate / weekInMonth / ageInMonthsExact', () => {
  const NOW = new Date(2026, 10, 29, 9, 0);

  it('reads a stored date string', () => {
    expect(monthFromBirthDate('2026-05-29', NOW)).toBe(6);
    expect(monthFromBirthDate('2027-02-01', NOW)).toBe(1);
    expect(monthFromBirthDate('', NOW)).toBeNull();
    expect(monthFromBirthDate('not a date', NOW)).toBeNull();
  });

  it('counts the week since the last monthly birthday', () => {
    expect(weekInMonth('2026-05-29', NOW)).toBe(1);
    expect(weekInMonth('2026-05-15', NOW)).toBe(3);
    expect(weekInMonth('2026-05-01', NOW)).toBe(4);
  });

  it('gives exact months for vaccine windows', () => {
    // 42 days old: past the 6-week (1.5 month) mark? Not quite.
    expect(ageInMonthsExact('2026-10-18', NOW)).toBeCloseTo(42 / 30.4375, 5);
    expect(ageInMonthsExact('2026-05-29', NOW)).toBeCloseTo(184 / 30.4375, 5);
    expect(ageInMonthsExact('2027-01-01', NOW)).toBe(0);
    expect(ageInMonthsExact('', NOW)).toBeNull();
  });
});

describe('formatting', () => {
  it('writes dates the way the picker shows them', () => {
    expect(formatLongDate(date(2026, 6, 10))).toBe('Wednesday, 10 June 2026');
    expect(formatShortDate(date(2026, 6, 10))).toBe('10 Jun 2026');
  });
});
