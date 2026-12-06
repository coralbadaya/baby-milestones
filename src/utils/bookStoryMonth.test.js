import { describe, it, expect } from 'vitest';
import {
  babyBookStoriesPath,
  clampBookMonth,
  defaultBookStoryMonth,
  homePagerStartMonth,
  reminderStoryMonth,
  resolveBookStoryMonth,
} from './bookStoryMonth';

describe('clampBookMonth', () => {
  it('returns integers 1 through 12', () => {
    expect(clampBookMonth(1)).toBe(1);
    expect(clampBookMonth('2')).toBe(2);
    expect(clampBookMonth(12)).toBe(12);
  });

  it('returns null for missing or invalid values', () => {
    expect(clampBookMonth(null)).toBeNull();
    expect(clampBookMonth('')).toBeNull();
    expect(clampBookMonth('month')).toBeNull();
    expect(clampBookMonth(0)).toBeNull();
    expect(clampBookMonth(13)).toBeNull();
    expect(clampBookMonth(-2)).toBeNull();
  });
});

describe('defaultBookStoryMonth', () => {
  it('uses the baby age when it is in the first year', () => {
    expect(defaultBookStoryMonth(10)).toBe(10);
    expect(defaultBookStoryMonth(1)).toBe(1);
  });

  it('caps a baby older than 12 months at Month 12', () => {
    expect(defaultBookStoryMonth(18)).toBe(12);
  });

  it('falls back to Month 6 when age is missing', () => {
    expect(defaultBookStoryMonth(null)).toBe(6);
    expect(defaultBookStoryMonth(undefined)).toBe(6);
    expect(defaultBookStoryMonth(0)).toBe(6);
  });
});

describe('reminderStoryMonth', () => {
  it('keeps a first-year reminder month', () => {
    expect(reminderStoryMonth(11, 10)).toBe(11);
  });

  it('caps a reminder past Month 12', () => {
    expect(reminderStoryMonth(15, 14)).toBe(12);
  });

  it('falls back when the reminder has no month', () => {
    expect(reminderStoryMonth(null, 10)).toBe(10);
  });
});

describe('homePagerStartMonth', () => {
  it('starts on the current first-year month', () => {
    expect(homePagerStartMonth(10)).toBe(10);
  });

  it('starts on Month 12 when the baby is older than a year', () => {
    expect(homePagerStartMonth(18)).toBe(12);
  });
});

describe('resolveBookStoryMonth', () => {
  it('prefers a valid query month', () => {
    expect(resolveBookStoryMonth('2', 10)).toBe(2);
  });

  it('uses the default when the query is missing or invalid', () => {
    expect(resolveBookStoryMonth(null, 10)).toBe(10);
    expect(resolveBookStoryMonth('99', 10)).toBe(10);
  });
});

describe('babyBookStoriesPath', () => {
  it('builds the Stories URL with the month query', () => {
    expect(babyBookStoriesPath(2)).toBe('/baby/book/stories?month=2');
  });

  it('caps an out-of-range month onto Month 12', () => {
    expect(babyBookStoriesPath(15)).toBe('/baby/book/stories?month=12');
  });
});
