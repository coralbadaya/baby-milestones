import { describe, expect, it } from 'vitest';
import {
  bookCoverPhoto,
  bookSampleFor,
  canChooseCover,
  monthCover,
  monthPhotos,
  monthPicture,
  photoAlt,
  withCover,
} from './bookSamples.js';

const photo = (id, month, extra = {}) => ({
  id,
  photo_month: month,
  data_url: `data:${id}`,
  captured_at: '2026-01-01T00:00:00Z',
  ...extra,
});

describe('bookSampleFor', () => {
  it('gives both sizes and a description for a first-year month', () => {
    expect(bookSampleFor(3)).toEqual({
      thumb: '/images/journey/book/month-03-320.webp',
      cover: '/images/journey/book/month-03-640.webp',
      alt: expect.stringContaining('cooing'),
    });
    expect(bookSampleFor('12').cover).toBe('/images/journey/book/month-12-640.webp');
  });

  it('has nothing outside the first year', () => {
    expect(bookSampleFor(0)).toBeNull();
    expect(bookSampleFor(13)).toBeNull();
    expect(bookSampleFor(null)).toBeNull();
  });
});

describe('monthPhotos and monthCover', () => {
  const photos = [
    photo('old', 4, { captured_at: '2026-01-01T00:00:00Z' }),
    photo('new', 4, { captured_at: '2026-03-01T00:00:00Z' }),
    photo('other', 5),
    { id: 'broken', photo_month: 4 },
  ];

  it('shows the newest first and skips photos with nothing to show', () => {
    expect(monthPhotos(photos, 4).map((p) => p.id)).toEqual(['new', 'old']);
    expect(monthCover(photos, 4).id).toBe('new');
  });

  it('puts the chosen cover first', () => {
    const chosen = photos.map((p) => (p.id === 'old' ? { ...p, is_cover: true } : p));
    expect(monthPhotos(chosen, 4).map((p) => p.id)).toEqual(['old', 'new']);
    expect(monthCover(chosen, 4).id).toBe('old');
  });

  it('keeps the stored order when dates are missing', () => {
    const undated = [{ id: 'a', photo_month: 2, data_url: 'x' }, { id: 'b', photo_month: 2, data_url: 'y' }];
    expect(monthPhotos(undated, 2).map((p) => p.id)).toEqual(['a', 'b']);
  });

  it('has no cover for an empty month', () => {
    expect(monthCover(photos, 9)).toBeNull();
    expect(monthCover(null, 4)).toBeNull();
  });
});

describe('bookCoverPhoto', () => {
  const photos = [photo('m3', 3), photo('m8', 8), photo('m5', 5)];

  it('is the photo of the month the baby is in', () => {
    expect(bookCoverPhoto(photos, 5).id).toBe('m5');
  });

  it('falls back to the latest month with a photo', () => {
    expect(bookCoverPhoto(photos, 10).id).toBe('m8');
    expect(bookCoverPhoto(photos, null).id).toBe('m8');
  });

  it('uses month 12 for a baby past the first year', () => {
    expect(bookCoverPhoto([...photos, photo('m12', 12)], 20).id).toBe('m12');
  });

  it('is nothing for an empty album', () => {
    expect(bookCoverPhoto([], 4)).toBeNull();
  });
});

describe('monthPicture', () => {
  it('uses the parent’s own photo, never marked as a sample', () => {
    const picture = monthPicture({ month: 4, currentMonth: 2, photos: [photo('mine', 4, { caption: ' Bath time ' })] });
    expect(picture).toEqual({ src: 'data:mine', alt: 'Bath time', sample: false });
  });

  it('shows a sample for a month the baby has reached', () => {
    expect(monthPicture({ month: 4, currentMonth: 6 })).toEqual({
      src: '/images/journey/book/month-04-320.webp',
      alt: expect.any(String),
      sample: true,
    });
    expect(monthPicture({ month: 6, currentMonth: 6, size: 'cover' }).src)
      .toBe('/images/journey/book/month-06-640.webp');
  });

  it('shows no picture for a month still to come', () => {
    expect(monthPicture({ month: 7, currentMonth: 6 })).toBeNull();
  });

  it('shows no picture when the age is unknown', () => {
    expect(monthPicture({ month: 1, currentMonth: null })).toBeNull();
    expect(monthPicture({ month: 1 })).toBeNull();
  });

  it('treats every first-year month as reached once the baby is past it', () => {
    expect(monthPicture({ month: 12, currentMonth: 20 }).sample).toBe(true);
  });

  it('has nothing for a month outside the book', () => {
    expect(monthPicture({ month: 14, currentMonth: 20 })).toBeNull();
  });
});

describe('photoAlt', () => {
  it('falls back to the month', () => {
    expect(photoAlt({ caption: '' }, 10)).toBe('Photo from month 10');
    expect(photoAlt({ caption: 'First steps' }, 10)).toBe('First steps');
  });
});

describe('canChooseCover', () => {
  it('is always possible on this device', () => {
    expect(canChooseCover({ signedIn: false, photos: [] })).toBe(true);
  });

  it('needs the saved album to know about covers', () => {
    expect(canChooseCover({ signedIn: true, photos: [photo('a', 1)] })).toBe(false);
    expect(canChooseCover({ signedIn: true, photos: [photo('a', 1, { is_cover: false })] })).toBe(true);
    expect(canChooseCover({ signedIn: true, photos: [] })).toBe(false);
  });
});

describe('withCover', () => {
  it('keeps one cover per month', () => {
    const photos = [photo('a', 3, { is_cover: true }), photo('b', 3), photo('c', 4, { is_cover: true })];
    const next = withCover(photos, 'b');
    expect(next.map((p) => [p.id, Boolean(p.is_cover)])).toEqual([['a', false], ['b', true], ['c', true]]);
  });

  it('changes nothing for a photo it does not know', () => {
    const photos = [photo('a', 3)];
    expect(withCover(photos, 'zzz')).toBe(photos);
  });
});
