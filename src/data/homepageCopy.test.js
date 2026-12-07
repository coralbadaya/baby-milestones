import { describe, expect, it } from 'vitest';
import { PLUS_PROMO_OPEN } from '../constants/premium';
import { bookPlusLine, homePlusLine, HOME_JOBS } from './homepageCopy';

describe('homepage Plus copy', () => {
  it('keeps the open promo off the home tiles', () => {
    if (!PLUS_PROMO_OPEN) return;
    expect(homePlusLine(false)).not.toMatch(/promo/i);
    expect(bookPlusLine(false)).not.toMatch(/promo/i);
    expect(HOME_JOBS.find((job) => job.label === 'Baby book')?.detail).not.toMatch(/promo/i);
    expect(HOME_JOBS.find((job) => job.label === 'Plus')?.detail).not.toMatch(/promo/i);
    expect(HOME_JOBS.find((job) => job.label === 'Baby book')?.detail).toMatch(/flipbook/i);
  });
});
