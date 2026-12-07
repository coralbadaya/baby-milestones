import { describe, expect, it } from 'vitest';
import { BOOK_OCCASIONS, detectFestivalFromDate, FAMILY_RITUALS } from './festivalCalendar';

describe('festival calendar', () => {
  it('offers the Indian festivals and the two ceremonies', () => {
    const names = BOOK_OCCASIONS.map((item) => item.name);
    expect(names).toEqual(expect.arrayContaining([
      'Holi',
      'Raksha Bandhan',
      'Navratri',
      'Pongal',
      'Onam',
      'Eid-ul-Adha',
      'Eid-ul-Fitr',
      'Diwali',
      'Christmas',
      'Annaprashan',
      'Namkaran',
    ]));
    expect(FAMILY_RITUALS.map((item) => item.id)).toEqual(['annaprashan', 'namkaran']);
  });

  it('still hints Christmas from a photo date, and does not guess a ceremony', () => {
    expect(detectFestivalFromDate('2025-12-25')?.id).toBe('christmas');
    expect(detectFestivalFromDate('2025-01-15')?.id).toBe('pongal');
    expect(detectFestivalFromDate('2025-03-12')?.id).toBe('holi');
  });
});
