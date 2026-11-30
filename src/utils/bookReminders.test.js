import { describe, it, expect } from 'vitest';
import { getMonthlyChapterReminder, getTimeCapsuleUnlockYear } from './bookReminders';

describe('bookReminders', () => {
  it('returns fallback when no birth date', () => {
    const r = getMonthlyChapterReminder(null);
    expect(r.message).toContain('birth date');
  });

  it('computes unlock year as birth + 18', () => {
    expect(getTimeCapsuleUnlockYear('2024-06-15')).toBe(2042);
  });

  it('includes month turn in reminder', () => {
    const birth = new Date();
    birth.setMonth(birth.getMonth() - 6);
    const r = getMonthlyChapterReminder(birth.toISOString().slice(0, 10), 'Aria');
    expect(r.monthTurn).toBeGreaterThan(5);
    expect(r.message).toContain('Aria');
  });

  it('names the next month the baby turns and the date it falls on', () => {
    const r = getMonthlyChapterReminder('2026-06-10', 'Aria Rao', new Date(2026, 10, 28));
    expect(r.monthTurn).toBe(6);
    expect(r.message).toBe('Aria turns 6 months on Thursday 10 December. Write the story for that month.');
  });

  it('keeps the whole default name when no name is set', () => {
    const r = getMonthlyChapterReminder('2026-06-10', 'Your little one', new Date(2026, 10, 28));
    expect(r.message).toMatch(/^Your little one turns 6 months/);
  });

  it('says so when the baby turns a month today', () => {
    const r = getMonthlyChapterReminder('2026-06-10', 'Aria', new Date(2026, 11, 10));
    expect(r.message).toBe('Aria is 6 months today. Write the story for this month.');
  });

  it('lands a 31st on the last day of a shorter month', () => {
    const r = getMonthlyChapterReminder('2026-01-31', 'Aria', new Date(2026, 1, 10));
    expect(r.message).toBe('Aria turns 1 month on Saturday 28 February. Write the story for that month.');
  });
});
