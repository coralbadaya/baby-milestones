import { describe, expect, it } from 'vitest';
import { JOURNEY_LENGTH, JOURNEY_STOPS, LAST_STOP, isAtStop, stopCount, stopFromLocation } from './stops';
import { journeyKey } from './keys';
import { readJourney, readMuted, writeJourney, writeMuted } from './journeyStore';

const at = (path, remembered = 1) => {
  const [pathname, query = ''] = path.split('?');
  return stopFromLocation(pathname, query ? `?${query}` : '', remembered);
};

describe('journey stops', () => {
  it('starts and ends on Today, with seven stops between', () => {
    expect(JOURNEY_STOPS[0].path).toBe('/');
    expect(JOURNEY_STOPS[LAST_STOP].path).toBe('/');
    expect(JOURNEY_LENGTH).toBe(7);
    expect(stopCount(3)).toBe('3 of 7');
  });

  it('gives every stop a place on the page, a label and words', () => {
    JOURNEY_STOPS.slice(1).forEach((stop) => {
      expect(stop.target.length).toBeGreaterThan(0);
      expect(stop.label).toBeTruthy();
      expect(stop.title).toBeTruthy();
      expect(stop.text).toBeTruthy();
    });
  });

  it('knows each stop from its own address', () => {
    JOURNEY_STOPS.slice(1, LAST_STOP).forEach((stop, i) => {
      expect(at(stop.path, 99)).toBe(i + 1);
    });
  });

  it('tells the Album tabs apart by their view', () => {
    expect(at('/baby/book?view=months')).toBe(1);
    expect(at('/baby/book?view=print')).toBe(3);
    expect(at('/baby/book/home?view=print')).toBe(3);
    expect(at('/baby/book?view=more')).toBe(null);
  });

  it('needs the month for the story stop, not the listen flag', () => {
    expect(at('/baby/book/stories?month=2')).toBe(2);
    expect(at('/baby/book/stories?month=2&listen=1')).toBe(2);
    expect(at('/baby/book/stories?month=5')).toBe(null);
  });

  it('reads Today as the stop remembered: the start or the way home', () => {
    expect(at('/', LAST_STOP)).toBe(LAST_STOP);
    expect(at('/', 0)).toBe(0);
    expect(at('/', 4)).toBe(null);
  });

  it('is off the thread on any other page', () => {
    expect(at('/guides')).toBe(null);
    expect(at('/baby')).toBe(null);
  });

  it('matches paths with a trailing slash', () => {
    expect(isAtStop(JOURNEY_STOPS[4], '/baby/book/book/', '')).toBe(true);
  });
});

describe('journey keys', () => {
  const key = (k, extra = {}) => ({ key: k, ...extra });

  it('moves on, back, and leaves', () => {
    expect(journeyKey(key('ArrowRight'))).toBe('next');
    expect(journeyKey(key('ArrowLeft'))).toBe('back');
    expect(journeyKey(key('Escape'))).toBe('leave');
    expect(journeyKey(key('ArrowDown'))).toBe(null);
  });

  it('leaves typing alone', () => {
    expect(journeyKey(key('ArrowRight'), { inField: true })).toBe(null);
    expect(journeyKey(key('Escape'), { inField: true })).toBe(null);
  });

  it('leaves tabs and sliders their own arrows, but Escape still leaves', () => {
    expect(journeyKey(key('ArrowLeft'), { inArrowWidget: true })).toBe(null);
    expect(journeyKey(key('Escape'), { inArrowWidget: true })).toBe('leave');
  });

  it('gives every key to an open sheet', () => {
    expect(journeyKey(key('ArrowRight'), { sheetOpen: true })).toBe(null);
    expect(journeyKey(key('Escape'), { inDialog: true })).toBe(null);
  });

  it('ignores keys with a modifier and keys already used', () => {
    expect(journeyKey(key('ArrowRight', { altKey: true }))).toBe(null);
    expect(journeyKey(key('ArrowLeft', { metaKey: true }))).toBe(null);
    expect(journeyKey(key('ArrowRight', { defaultPrevented: true }))).toBe(null);
  });
});

describe('journey store', () => {
  const memory = () => {
    const data = new Map();
    return {
      getItem: (k) => (data.has(k) ? data.get(k) : null),
      setItem: (k, v) => data.set(k, String(v)),
      removeItem: (k) => data.delete(k),
    };
  };

  it('is new until something is kept', () => {
    expect(readJourney(memory())).toEqual({ status: 'new', stop: 0 });
  });

  it('keeps the status and the stop', () => {
    const store = memory();
    writeJourney({ status: 'on', stop: 3 }, store);
    expect(readJourney(store)).toEqual({ status: 'on', stop: 3 });
  });

  it('treats a broken entry as none', () => {
    const store = memory();
    store.setItem('yarntrailsJourney', '{oops');
    expect(readJourney(store).status).toBe('new');
    store.setItem('yarntrailsJourney', JSON.stringify({ status: 'weird', stop: 2 }));
    expect(readJourney(store).status).toBe('new');
  });

  it('remembers the music being off', () => {
    const store = memory();
    expect(readMuted(store)).toBe(false);
    writeMuted(true, store);
    expect(readMuted(store)).toBe(true);
    writeMuted(false, store);
    expect(readMuted(store)).toBe(false);
  });
});
