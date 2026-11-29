import { describe, expect, it } from 'vitest';
import {
  childAgeShort,
  childDisplayName,
  childErrorMessage,
  childInitials,
  childToRow,
  isGiftRelation,
  isMissingColumnError,
  nextAccent,
  pickActiveChild,
  rowToChild,
  sortChildren,
  validateChildName,
} from './children';

const TODAY = { year: 2026, month: 10, day: 29 };

const row = (over = {}) => ({
  id: 'a',
  name: 'Mia',
  birth_date: '2026-06-10',
  is_primary: true,
  relation: 'mine',
  accent: 'mint',
  created_at: '2026-06-11T00:00:00Z',
  ...over,
});

describe('rowToChild', () => {
  it('maps a profile row', () => {
    expect(rowToChild(row())).toEqual({
      id: 'a',
      name: 'Mia',
      birthDate: '2026-06-10',
      relation: 'mine',
      accent: 'mint',
      isPrimary: true,
      createdAt: '2026-06-11T00:00:00Z',
    });
  });

  it('treats the signup placeholder name as no name and fills gaps from before the migration', () => {
    const child = rowToChild({ id: 'b', name: 'Baby', birth_date: null, is_primary: false });
    expect(child).toMatchObject({ name: '', birthDate: '', relation: 'mine', accent: 'peach' });
  });

  it('ignores unknown relations and colours', () => {
    expect(rowToChild(row({ relation: 'cousin', accent: 'teal' }))).toMatchObject({ relation: 'mine', accent: 'peach' });
  });
});

describe('sortChildren / pickActiveChild', () => {
  const first = rowToChild(row({ id: 'p', is_primary: true, created_at: '2026-01-02' }));
  const older = rowToChild(row({ id: 'o', is_primary: false, created_at: '2025-01-01' }));
  const newer = rowToChild(row({ id: 'n', is_primary: false, created_at: '2026-05-01' }));

  it('puts the primary child first, then by when they were added', () => {
    expect(sortChildren([newer, first, older]).map((c) => c.id)).toEqual(['p', 'o', 'n']);
  });

  it('keeps the remembered child, or falls back to the primary one', () => {
    const list = [first, older, newer];
    expect(pickActiveChild(list, 'n').id).toBe('n');
    expect(pickActiveChild(list, 'gone').id).toBe('p');
    expect(pickActiveChild([], 'n')).toBeNull();
  });
});

describe('names and ages', () => {
  it('makes initials and fallbacks', () => {
    expect(childInitials('Mia')).toBe('M');
    expect(childInitials('aarav kumar singh')).toBe('AS');
    expect(childInitials('  ')).toBe('');
    expect(childDisplayName({ name: '' }, 0)).toBe('Your baby');
    expect(childDisplayName({ name: '' }, 2)).toBe('Child 3');
  });

  it('gives a short age', () => {
    expect(childAgeShort('2026-11-27', TODAY)).toBe('Newborn');
    expect(childAgeShort('2026-11-01', TODAY)).toBe('4 wk');
    expect(childAgeShort('2026-06-10', TODAY)).toBe('5 mo');
    expect(childAgeShort('2023-06-10', TODAY)).toBe('3 yr');
    expect(childAgeShort('', TODAY)).toBe('');
    expect(childAgeShort('2027-01-01', TODAY)).toBe('');
  });

  it('checks a typed name', () => {
    expect(validateChildName('  ')).toMatch(/name/);
    expect(validateChildName('x'.repeat(61))).toMatch(/60/);
    expect(validateChildName(' Leo ')).toBeNull();
  });
});

describe('writing a child', () => {
  it('cleans the form into columns', () => {
    expect(childToRow({ name: '  Leo ', birthDate: '', relation: 'grandchild', accent: 'rose' })).toEqual({
      name: 'Leo',
      birth_date: null,
      relation: 'grandchild',
      accent: 'rose',
    });
  });

  it('gives each new child an unused colour', () => {
    expect(nextAccent([{ accent: 'peach' }, { accent: 'mint' }])).toBe('lavender');
    expect(nextAccent([])).toBe('peach');
  });

  it('knows a gift from your own child', () => {
    expect(isGiftRelation('mine')).toBe(false);
    expect(isGiftRelation('friend')).toBe(true);
  });
});

describe('errors', () => {
  it('spots a database without the new columns', () => {
    expect(isMissingColumnError({ code: 'PGRST204', message: "Could not find the 'accent' column" })).toBe(true);
    expect(isMissingColumnError({ code: '42501' })).toBe(false);
  });

  it('explains the child limit and the last child', () => {
    expect(childErrorMessage({ hint: 'child_limit' })).toMatch(/12/);
    expect(childErrorMessage({ message: 'An account keeps at least one child' })).toMatch(/at least one/);
    expect(childErrorMessage(new Error('fetch failed'))).toMatch(/try again/);
  });
});
