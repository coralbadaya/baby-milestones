import { describe, expect, it } from 'vitest';
import { cameFromLabel, hasSourceColumns, lullabookViaLabel, matchesSourceFilter } from './userSource.js';

const yt = { created_on: 'yarntrails', came_from: 'yarntrails', came_via: 'signup', joined_at: '2026-12-01T00:00:00Z', lullabook_joined_at: null };
const both = { ...yt, came_via: 'existing', lullabook_joined_at: '2026-12-12T00:00:00Z', lullabook_came_via: 'baby_book_print' };
const studio = { created_on: 'lullabook', came_from: 'lullabook', came_via: null, joined_at: null, lullabook_joined_at: '2026-12-12T00:00:00Z', lullabook_came_via: 'signup' };
const studioVisited = { ...studio, came_via: 'lullabook_link', joined_at: '2026-12-13T00:00:00Z' };

describe('cameFromLabel', () => {
  it('names the site and the way in', () => {
    expect(cameFromLabel(yt)).toBe('Yarn Trails · sign-up');
    expect(cameFromLabel(both)).toBe('Yarn Trails · before 12 Dec 2026');
    expect(cameFromLabel(studioVisited)).toBe('Lullabook · link from Lullabook');
  });

  it('says when an account made at Lullabook has not opened Yarn Trails', () => {
    expect(cameFromLabel(studio)).toBe('Lullabook · not opened Yarn Trails yet');
  });

  it('is a dash without the columns', () => {
    expect(cameFromLabel({ id: 'x' })).toBe('—');
    expect(cameFromLabel(null)).toBe('—');
  });
});

describe('lullabookViaLabel', () => {
  it('names the way in to Lullabook, for those who use it', () => {
    expect(lullabookViaLabel(both)).toBe('sent a baby book');
    expect(lullabookViaLabel(studio)).toBe('sign-up');
    expect(lullabookViaLabel(yt)).toBe('');
  });
});

describe('matchesSourceFilter', () => {
  const rows = [yt, both, studio, studioVisited];
  const pick = (filter) => rows.filter((row) => matchesSourceFilter(row, filter));

  it('sorts accounts under each filter', () => {
    expect(pick('all')).toHaveLength(4);
    expect(pick('yarntrails_only')).toEqual([yt]);
    expect(pick('uses_lullabook')).toEqual([both, studio, studioVisited]);
    expect(pick('started_at_lullabook')).toEqual([studio, studioVisited]);
  });
});

describe('hasSourceColumns', () => {
  it('tells an older database from a newer one', () => {
    expect(hasSourceColumns([yt])).toBe(true);
    expect(hasSourceColumns([{ id: 'x', display_name: 'A' }])).toBe(false);
    expect(hasSourceColumns([])).toBe(false);
  });
});
