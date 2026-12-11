import { describe, expect, it } from 'vitest';
import { arrivedFromLullabook, joinVia, looksLikeLullabook, noteArrival, signupVia } from './arrival.js';

const fakeStorage = () => {
  const map = new Map();
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, v) };
};
const BOOK = 'https://book.yarntrails.com';

describe('looksLikeLullabook', () => {
  it('knows a visit that started at Lullabook', () => {
    expect(looksLikeLullabook({ search: '?from=lullabook', lullabookUrl: BOOK })).toBe(true);
    expect(looksLikeLullabook({ search: `?next=${encodeURIComponent(`${BOOK}/#/`)}`, lullabookUrl: BOOK })).toBe(true);
    expect(looksLikeLullabook({ referrer: `${BOOK}/`, lullabookUrl: BOOK })).toBe(true);
  });

  it('does not mistake other visits for one', () => {
    expect(looksLikeLullabook({ lullabookUrl: BOOK })).toBe(false);
    expect(looksLikeLullabook({ search: '?from=newsletter', lullabookUrl: BOOK })).toBe(false);
    expect(looksLikeLullabook({ search: '?next=https%3A%2F%2Fevil.example%2F', lullabookUrl: BOOK })).toBe(false);
    expect(looksLikeLullabook({ referrer: 'https://www.google.com/', lullabookUrl: BOOK })).toBe(false);
    expect(looksLikeLullabook({ referrer: 'https://book.yarntrails.com.evil.example/', lullabookUrl: BOOK })).toBe(false);
  });
});

describe('the way in', () => {
  it('is remembered for the tab once seen', () => {
    const storage = fakeStorage();
    expect(arrivedFromLullabook(storage)).toBe(false);
    expect(signupVia(storage)).toBe('signup');
    expect(joinVia(storage)).toBe('direct');

    noteArrival({ search: '?from=lullabook', referrer: '', storage });
    // Later pages carry no hint, and do not forget it.
    noteArrival({ search: '', referrer: '', storage });
    expect(arrivedFromLullabook(storage)).toBe(true);
    expect(signupVia(storage)).toBe('lullabook_link');
    expect(joinVia(storage)).toBe('lullabook_link');
  });

  it('works with storage blocked', () => {
    expect(arrivedFromLullabook(null)).toBe(false);
    expect(() => noteArrival({ search: '?from=lullabook', referrer: '', storage: null })).not.toThrow();
  });
});
