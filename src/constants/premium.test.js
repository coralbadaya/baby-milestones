import { describe, expect, it } from 'vitest';
import { PLUS_PROMO_ENDS_AT, promoOpenAt } from './premium';

describe('promoOpenAt', () => {
  it('is open at 23:00 India time on 31 March 2027', () => {
    expect(promoOpenAt(Date.parse('2027-03-31T17:30:00.000Z'))).toBe(true);
    expect(promoOpenAt(Date.parse(PLUS_PROMO_ENDS_AT))).toBe(true);
  });

  it('is closed on 1 April 2027', () => {
    expect(promoOpenAt(Date.parse('2027-03-31T18:30:00.000Z'))).toBe(false);
  });
});
