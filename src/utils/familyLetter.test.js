import { describe, expect, it } from 'vitest';
import {
  familyMainAction,
  familyPeople,
  letterDeleteAllowed,
  letterOpening,
  letterSavePlan,
  letterUnlockDate,
  letterUnlockLabel,
} from './familyLetter.js';

describe('letterUnlockDate', () => {
  it('is the 18th birthday', () => {
    expect(letterUnlockDate('2026-02-05').toISOString().slice(0, 10)).toBe('2044-02-05');
  });

  it('is 18 years from now with no birth date, or one that cannot be read', () => {
    const now = new Date('2026-12-10T00:00:00Z');
    expect(letterUnlockDate('', now).getUTCFullYear()).toBe(2044);
    expect(letterUnlockDate('not a date', now).getUTCFullYear()).toBe(2044);
  });
});

describe('letterUnlockLabel', () => {
  it('names the day when the birth date is known', () => {
    expect(letterUnlockLabel('2026-02-05')).toBe('5 February 2044');
  });

  it('names only the year when it is not', () => {
    expect(letterUnlockLabel('', new Date('2026-12-10T00:00:00Z'))).toBe('2044');
  });
});

describe('letterSavePlan', () => {
  it('writes a new letter the first time', () => {
    expect(letterSavePlan(null, 'hello', { babyProfileId: 'b', unlockAt: '2044-02-05' })).toEqual({
      action: 'seal',
      babyProfileId: 'b',
      contentText: 'hello',
      unlockAt: '2044-02-05',
      sealedForPrint: true,
    });
  });

  it('updates the existing letter on a second seal', () => {
    expect(letterSavePlan({ id: 'cap-1' }, 'hello again', { babyProfileId: 'b', unlockAt: '2044-02-05' })).toEqual({
      action: 'update',
      id: 'cap-1',
      contentText: 'hello again',
    });
  });
});

describe('letterDeleteAllowed', () => {
  it('waits until the parent confirms', () => {
    expect(letterDeleteAllowed(false)).toBe(false);
    expect(letterDeleteAllowed(true)).toBe(true);
  });
});

describe('letterOpening', () => {
  it('keeps a short letter whole', () => {
    expect(letterOpening('  Dear one,\n you are loved. ')).toBe('Dear one, you are loved.');
  });

  it('cuts a long one at a word', () => {
    const text = 'Dear one, on the day you read this you will be eighteen and the whole world will be waiting for you outside.';
    const opening = letterOpening(text, 60);
    expect(opening.endsWith('…')).toBe(true);
    expect(opening.length).toBeLessThanOrEqual(61);
    expect(text.startsWith(opening.slice(0, -1))).toBe(true);
    expect(text[opening.length - 1]).toBe(' ');
  });

  it('is empty for nothing', () => {
    expect(letterOpening(null)).toBe('');
  });
});

describe('familyMainAction', () => {
  it('asks to invite someone while the circle is empty', () => {
    expect(familyMainAction({ people: 0, messages: 0, hasLetter: false })).toBe('invite');
    expect(familyMainAction({ people: 0, messages: 0, hasLetter: true })).toBe('invite');
  });

  it('then asks for the letter', () => {
    expect(familyMainAction({ people: 2, messages: 3, hasLetter: false })).toBe('letter');
  });

  it('then has no main button', () => {
    expect(familyMainAction({ people: 1, messages: 1, hasLetter: true })).toBeNull();
  });
});

describe('familyPeople', () => {
  it('lists each person once', () => {
    const blessings = [
      { id: 'a', voice_profiles: { display_name: 'Nani ' } },
      { id: 'b', voice_profiles: { display_name: 'Nani' } },
      { id: 'c', voice_profiles: { display_name: 'Dada' } },
      { id: 'd', voice_profiles: null },
    ];
    expect(familyPeople(blessings)).toEqual([{ id: 'a', name: 'Nani' }, { id: 'c', name: 'Dada' }]);
    expect(familyPeople(null)).toEqual([]);
  });

  it('includes everyone invited, marking who has not recorded yet', () => {
    const profiles = [
      { id: 'u', role: 'grandparent', status: 'pending', display_name: 'Usha', sample_storage_path: null },
      { id: 'n', role: 'grandparent', status: 'pending', display_name: 'Nani', sample_storage_path: 'invites/t/n.webm' },
      { id: 'r', role: 'grandparent', status: 'revoked', display_name: 'Gone' },
      { id: 'p', role: 'parent', status: 'active', display_name: 'You' },
    ];
    const blessings = [{ id: 'b', voice_profiles: { display_name: 'Nani' } }, { id: 'c', voice_profiles: { display_name: 'Dada' } }];
    expect(familyPeople(blessings, profiles)).toEqual([
      { id: 'u', name: 'Usha', waiting: true },
      { id: 'n', name: 'Nani' },
      { id: 'c', name: 'Dada' },
    ]);
  });
});
