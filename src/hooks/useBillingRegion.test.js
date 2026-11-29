import { describe, expect, it } from 'vitest';
import { guessBillingRegion } from './useBillingRegion';

describe('guessBillingRegion', () => {
  it('guesses India from the time zone or an Indian locale', () => {
    expect(guessBillingRegion('Asia/Kolkata', ['en-GB'])).toBe('IN');
    expect(guessBillingRegion('Asia/Calcutta')).toBe('IN');
    expect(guessBillingRegion('Europe/London', ['hi-IN', 'en'])).toBe('IN');
  });

  it('guesses the rest of the world otherwise', () => {
    expect(guessBillingRegion('America/New_York', ['en-US'])).toBe('ROW');
    expect(guessBillingRegion('', [])).toBe('ROW');
  });
});
