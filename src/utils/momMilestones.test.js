import { afterEach, describe, it, expect, vi } from 'vitest';
import {
  getPostpartumWeek,
  getPostpartumMonth,
  isCurrentPeriod,
  getDefaultMomMilestonePeriodId,
} from './momMilestones';
import { momMilestonePeriods } from '../data/momMilestones';

describe('momMilestones', () => {
  const birth = '2025-01-01';

  it('computes postpartum week from birth date', () => {
    const week = getPostpartumWeek(birth);
    expect(week).toBeTypeOf('number');
    expect(week).toBeGreaterThanOrEqual(0);
  });

  it('computes postpartum month from birth date', () => {
    const month = getPostpartumMonth(birth);
    expect(month).toBeTypeOf('number');
    expect(month).toBeGreaterThanOrEqual(1);
    expect(month).toBeLessThanOrEqual(12);
  });

  it('marks current period for week-based windows', () => {
    const period = momMilestonePeriods.find((p) => p.id === 'pp-weeks-0-2');
    expect(period).toBeDefined();
    expect(isCurrentPeriod(period, birth)).toBeTypeOf('boolean');
  });

  it('returns a default period id', () => {
    const id = getDefaultMomMilestonePeriodId(birth);
    expect(momMilestonePeriods.some((p) => p.id === id)).toBe(true);
  });
});

describe('postpartum month follows the one month rule', () => {
  afterEach(() => { vi.useRealTimers(); });
  const at = (iso) => { vi.useFakeTimers(); vi.setSystemTime(new Date(`${iso}T10:00:00`)); };
  const current = (birth) => momMilestonePeriods.find((p) => isCurrentPeriod(p, birth))?.label;

  it('counts completed months', () => {
    at('2026-11-29');
    expect(getPostpartumMonth('2026-07-29')).toBe(4);
    expect(getPostpartumMonth('2026-11-20')).toBe(1);
  });

  it('picks the period a mother is actually in', () => {
    at('2026-11-29');
    expect(current('2026-08-25')).toBe('Months 3–4'); // week 13, just past the week periods
    expect(current('2026-07-29')).toBe('Months 3–4'); // 4 months
    expect(current('2026-06-29')).toBe('Months 5–6'); // 5 months
    expect(current('2026-11-20')).toBe('Weeks 0–2');
  });
});
