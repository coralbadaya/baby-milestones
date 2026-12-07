import { describe, it, expect } from 'vitest';
import { monthFromBirthDate } from './birthDate';
import { getMonthlyChapterReminder, getTimeCapsuleUnlockYear } from './bookReminders';

describe('bookReminders', () => {
  it('returns fallback when no birth date', () => {
    const r = getMonthlyChapterReminder(null);
    expect(r.message).toContain('birth date');
    expect(r.monthTurn).toBeNull();
  });

  it('computes unlock year as birth + 18', () => {
    expect(getTimeCapsuleUnlockYear('2024-06-15')).toBe(2042);
  });

  it('names the month the baby is in now', () => {
    const birth = new Date();
    birth.setMonth(birth.getMonth() - 6);
    const iso = birth.toISOString().slice(0, 10);
    const r = getMonthlyChapterReminder(iso, 'Aria');
    const storyMonth = Math.min(12, monthFromBirthDate(iso));
    expect(r.monthTurn).toBe(storyMonth);
    expect(r.message).toContain(`Write month ${storyMonth}'s story`);
    expect(r.message).toContain('Aria');
  });

  it('asks for the current month, not the next birthday', () => {
    const r = getMonthlyChapterReminder('2026-06-10', 'Aria Rao', new Date(2026, 10, 28));
    expect(r.monthTurn).toBe(5);
    expect(r.message).toBe("Aria is 5 months old. Write month 5's story.");
  });

  it('keeps the whole default name when no name is set', () => {
    const r = getMonthlyChapterReminder('2026-06-10', 'Your little one', new Date(2026, 10, 28));
    expect(r.message).toMatch(/^Your little one is 5 months old/);
  });

  it('says so when the baby turns a month today', () => {
    const r = getMonthlyChapterReminder('2026-06-10', 'Aria', new Date(2026, 11, 10));
    expect(r.message).toBe("Aria is 6 months today. Write month 6's story.");
  });

  it('writes month 1 before the first monthly birthday', () => {
    const r = getMonthlyChapterReminder('2026-01-31', 'Aria', new Date(2026, 1, 10));
    expect(r.monthTurn).toBe(1);
    expect(r.message).toBe("Aria is in the first month. Write month 1's story.");
  });
});
