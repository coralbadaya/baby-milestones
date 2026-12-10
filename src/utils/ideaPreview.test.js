import { describe, expect, it } from 'vitest';
import { IDEA_PREVIEWS, ideaLine, ideaPreview, ideaShortfall } from './ideaPreview.js';
import { BOOK_IDEA_DEFINITIONS } from '../data/bookIdeasConfig.js';

const own = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, dataUrl: `data:${i}`, month: i + 1 }));

describe('IDEA_PREVIEWS', () => {
  it('has a preview for every special page', () => {
    expect(Object.keys(IDEA_PREVIEWS).sort()).toEqual(Object.keys(BOOK_IDEA_DEFINITIONS).sort());
  });
});

describe('ideaPreview', () => {
  it('shows samples, and says so, until the parent has enough photos', () => {
    const preview = ideaPreview('littleHandsFeet', own(3));
    expect(preview.sample).toBe(true);
    expect(preview.pictures).toHaveLength(4);
    expect(preview.pictures.every((picture) => picture.src.startsWith('/images/journey/book/'))).toBe(true);
  });

  it('uses the parent’s own photos once there are enough, never mixed with samples', () => {
    const preview = ideaPreview('littleHandsFeet', own(7));
    expect(preview.sample).toBe(false);
    expect(preview.pictures).toHaveLength(4);
    expect(preview.pictures.every((picture) => picture.src.startsWith('data:'))).toBe(true);
  });

  it('spreads a series from the first month to the last', () => {
    const preview = ideaPreview('sameSpotSeries', own(10));
    expect(preview.pictures.map((picture) => picture.label)).toEqual(['1', '3', '5', '6', '8', '10']);
  });

  it('takes the newest photo for a one-picture page', () => {
    expect(ideaPreview('festivalFirsts', own(5)).pictures).toEqual([{ src: 'data:4', label: '5' }]);
  });

  it('skips photos with nothing to show', () => {
    const preview = ideaPreview('thenAndNow', [{ id: 'a' }, { id: 'b', dataUrl: 'data:b', month: 2 }]);
    expect(preview.sample).toBe(true);
  });

  it('draws the letter with no pictures', () => {
    expect(ideaPreview('letterAt18', own(9))).toEqual({ layout: 'letter', pictures: [], sample: false });
  });

  it('falls back to a grid for a page it does not know', () => {
    expect(ideaPreview('somethingNew', []).layout).toBe('quad');
  });
});

describe('ideaShortfall', () => {
  it('says nothing when there are enough photos', () => {
    expect(ideaShortfall({ creationType: 'photo-based', albumCount: 8, min: 6 })).toBe('');
  });

  it('counts what is missing', () => {
    expect(ideaShortfall({ creationType: 'photo-based', albumCount: 7, min: 8 })).toBe('Needs 1 more photo');
    expect(ideaShortfall({ creationType: 'photo-based', albumCount: 2, min: 6 })).toBe('Needs 4 more photos');
  });

  it('leaves an empty album to the line at the top of the screen', () => {
    expect(ideaShortfall({ creationType: 'photo-based', albumCount: 0, min: 6 })).toBe('');
    expect(ideaShortfall({ creationType: 'photo-based', albumCount: 0 })).toBe('');
  });

  it('says nothing for a letter or a chart', () => {
    expect(ideaShortfall({ creationType: 'text-based' })).toBe('');
    expect(ideaShortfall({ creationType: 'milestone-based', albumCount: 0, min: 0 })).toBe('');
  });
});

describe('ideaLine', () => {
  it('drops the leading "Makes"', () => {
    expect(ideaLine('Makes a page of just hands and feet.')).toBe('A page of just hands and feet.');
    expect(ideaLine('')).toBe('');
  });
});
