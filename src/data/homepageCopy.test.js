import { describe, expect, it } from 'vitest';
import { PLUS_PROMO_LINE, PLUS_PROMO_OPEN } from '../constants/premium';
import { bookPlusLine, homePlusLine, HOME_JOBS } from './homepageCopy';

describe('homepage Plus copy', () => {
  it('names the promo when Plus is open', () => {
    if (!PLUS_PROMO_OPEN) return;
    expect(homePlusLine(false)).toBe(PLUS_PROMO_LINE);
    expect(bookPlusLine(false)).toBe(PLUS_PROMO_LINE);
    expect(HOME_JOBS.find((job) => job.label === 'Baby book')?.detail).toMatch(/promo/i);
    expect(HOME_JOBS.find((job) => job.label === 'Plus')?.detail).toMatch(/promo/i);
  });
});
