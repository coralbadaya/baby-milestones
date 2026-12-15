import { describe, expect, it } from 'vitest';
import {
  BOOK_HOME_VIEWS,
  bookAge,
  bookHomeOpensOn,
  bookHomeViewParam,
  bookMonthNow,
  bookMonthStates,
  bookNextStep,
  bookStartedCount,
  monthSummary,
  photosForMonth,
} from './bookProgress';

const photo = (month, url = `photo-${month}.jpg`) => ({ id: `${month}-${url}`, photo_month: month, data_url: url });

describe('the baby’s month for the book', () => {
  it('is unknown with no birth date, never a guess', () => {
    for (const none of [null, undefined, '', 0, -2, 'soon', Number.NaN]) {
      expect(bookAge(none)).toBeNull();
      expect(bookMonthNow(none)).toBeNull();
    }
  });

  it('follows the baby through the first year, then stays on month 12', () => {
    expect(bookMonthNow(1)).toBe(1);
    expect(bookMonthNow(6)).toBe(6);
    expect(bookMonthNow('7')).toBe(7);
    expect(bookMonthNow(12)).toBe(12);
    expect(bookMonthNow(13)).toBe(12);
    expect(bookMonthNow(36)).toBe(12);
    expect(bookAge(20)).toBe(20);
  });
});

describe('what each month holds', () => {
  it('always lists the twelve months of the first year, in order', () => {
    const states = bookMonthStates();
    expect(states.map((s) => s.month)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(states.every((s) => s.photoCount === 0 && !s.hasStory && !s.started && s.thumb === null)).toBe(true);
  });

  it('with no birth date, no month is "now" and none is still to come', () => {
    const states = bookMonthStates({ photos: [photo(3)], currentMonth: null });
    expect(states.some((s) => s.isCurrent)).toBe(false);
    expect(states.some((s) => s.isFuture)).toBe(false);
    // What the parent added still shows.
    expect(states[2]).toMatchObject({ photoCount: 1, started: true, thumb: 'photo-3.jpg' });
  });

  it('puts each photo in the month it was added to, and shows the first as the picture', () => {
    const photos = [photo(6, 'new.jpg'), photo(6, 'older.jpg'), photo(2), { id: 'x', photo_month: 6 }];
    const states = bookMonthStates({ photos, currentMonth: 6 });
    expect(states[5]).toMatchObject({ month: 6, photoCount: 3, thumb: 'new.jpg', started: true, isCurrent: true });
    expect(states[1]).toMatchObject({ month: 2, photoCount: 1, thumb: 'photo-2.jpg', isCurrent: false, isFuture: false });
    expect(states[0]).toMatchObject({ photoCount: 0, thumb: null, started: false });
    expect(photosForMonth(photos, 6)).toHaveLength(3);
    expect(photosForMonth(photos, 13)).toEqual([]);
  });

  it('ignores photos with no usable month, or one outside the first year', () => {
    const photos = [photo(0), photo(13), photo('later'), { id: 'n' }, null, photo('4')];
    const states = bookMonthStates({ photos, currentMonth: 5 });
    expect(bookStartedCount(states)).toBe(1);
    expect(states[3].photoCount).toBe(1);
  });

  it('a photo that has not loaded yet still counts, without a picture', () => {
    const states = bookMonthStates({ photos: [{ id: 'p', photo_month: 4 }], currentMonth: 4 });
    expect(states[3]).toMatchObject({ photoCount: 1, thumb: null, started: true });
  });

  it('marks the months that have a story, when the story says its month', () => {
    const stories = [{ id: 'a', story_month: 3 }, { id: 'b', story_month: '3' }, { id: 'c' }, { id: 'd', story_month: 40 }, null];
    const states = bookMonthStates({ stories, currentMonth: 4 });
    expect(states.filter((s) => s.hasStory).map((s) => s.month)).toEqual([3]);
    expect(states[2].started).toBe(true);
    expect(bookStartedCount(states)).toBe(1);
  });

  it('knows which months are past, now, and still to come', () => {
    const states = bookMonthStates({ currentMonth: 4 });
    expect(states.filter((s) => s.isCurrent).map((s) => s.month)).toEqual([4]);
    expect(states.filter((s) => s.isFuture).map((s) => s.month)).toEqual([5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('after the first birthday the whole year is past: nothing is "now"', () => {
    const states = bookMonthStates({ currentMonth: 20 });
    expect(states.some((s) => s.isCurrent)).toBe(false);
    expect(states.some((s) => s.isFuture)).toBe(false);
  });
});

describe('the one next step', () => {
  const step = (input) => bookNextStep({ ...input, states: bookMonthStates(input) });

  it('asks for the birth date first, and for nothing else', () => {
    expect(step({ hasBirthDate: false, currentMonth: null })).toEqual({ kind: 'birth-date' });
    // Even with photos already added.
    expect(step({ hasBirthDate: false, currentMonth: null, photos: [photo(2)] })).toEqual({ kind: 'birth-date' });
    // A date that gives no month is the same as none.
    expect(step({ hasBirthDate: true, currentMonth: null })).toEqual({ kind: 'birth-date' });
  });

  it('then photos for the month the baby is in', () => {
    expect(step({ hasBirthDate: true, currentMonth: 6 })).toEqual({ kind: 'photos', month: 6 });
    // Photos in another month do not count for this one.
    expect(step({ hasBirthDate: true, currentMonth: 6, photos: [photo(5)] })).toEqual({ kind: 'photos', month: 6 });
  });

  it('then that month’s story', () => {
    expect(step({ hasBirthDate: true, currentMonth: 6, photos: [photo(6)] })).toEqual({ kind: 'story', month: 6 });
    // A story for another month is not this month's.
    expect(step({ hasBirthDate: true, currentMonth: 6, photos: [photo(6)], stories: [{ story_month: 5 }] })).toEqual({ kind: 'story', month: 6 });
  });

  it('then reading the book', () => {
    expect(step({ hasBirthDate: true, currentMonth: 6, photos: [photo(6)], stories: [{ story_month: 6 }] })).toEqual({ kind: 'read', month: 6 });
  });

  it('past the first year it works on month 12', () => {
    expect(step({ hasBirthDate: true, currentMonth: 20 })).toEqual({ kind: 'photos', month: 12 });
    expect(step({ hasBirthDate: true, currentMonth: 20, photos: [photo(12)] })).toEqual({ kind: 'story', month: 12 });
  });
});

describe('a month in a few words', () => {
  it('says how many photos and whether there is a story', () => {
    const [empty] = bookMonthStates();
    expect(monthSummary(empty)).toBe('No photos yet · sample story');
    const states = bookMonthStates({ photos: [photo(1), photo(2), photo(2)], stories: [{ story_month: 2 }] });
    expect(monthSummary(states[0])).toBe('1 photo · sample story');
    expect(monthSummary(states[1])).toBe('2 photos · your story');
    expect(monthSummary(undefined)).toBe('');
  });
});

describe('the tab the book’s home opens on', () => {
  const empty = bookMonthStates();
  const begun = bookMonthStates({ photos: [photo(3)] });

  it('is not decided until the photos and stories have loaded', () => {
    expect(bookHomeOpensOn({ loaded: false, states: empty })).toBeNull();
    expect(bookHomeOpensOn({ loaded: false, states: begun })).toBeNull();
  });

  it('is the months for a book with nothing in it, and Print once it has something', () => {
    expect(bookHomeOpensOn({ loaded: true, states: empty })).toBe('months');
    expect(bookHomeOpensOn({ loaded: true, states: begun })).toBe('print');
    expect(bookHomeOpensOn({ loaded: true })).toBe('months');
  });

  it('leaves that tab out of the address and names every other, so each can be reached', () => {
    for (const opensOn of ['months', 'print']) {
      const named = BOOK_HOME_VIEWS.map((view) => bookHomeViewParam(view, opensOn));
      expect(named.filter((value) => value === null)).toHaveLength(1);
      expect(bookHomeViewParam(opensOn, opensOn)).toBeNull();
    }
    // An empty book: Print is asked for by name, or it could never be opened.
    expect(bookHomeViewParam('print', 'months')).toBe('print');
    expect(bookHomeViewParam('months', 'print')).toBe('months');
    // Before the book has loaded the address behaves as it always did.
    expect(bookHomeViewParam('print', null)).toBeNull();
  });
});
