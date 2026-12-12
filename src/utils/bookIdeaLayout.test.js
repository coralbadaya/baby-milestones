import { describe, expect, it } from 'vitest';
import {
  canSubmitIdea,
  composeBookIdea,
  cropFrameStyle,
  editAlphabetLetter,
  ideaInvokeBody,
  ideaOutcome,
  measurementPoints,
  openIdeaDestination,
  prepareIdeaJob,
  suggestedOccasionId,
  visionInstruction,
} from './bookIdeaLayout.js';

function photos(ids, extra = {}) {
  return ids.map((id, index) => ({ id, month: index + 1, capturedAt: `2025-0${(index % 9) + 1}-01`, ...extra }));
}

describe('shared idea job', () => {
  it('sends measurements only for the growth chart', () => {
    const milestones = [{ date: '2025-01-01', weightKg: '4' }];
    expect(ideaInvokeBody({
      conceptId: 'growthChart',
      matchedPhotoIds: [],
      milestones,
      babyProfileId: 'child',
    }).milestones).toEqual(milestones);
    expect(ideaInvokeBody({
      conceptId: 'sameSpotSeries',
      matchedPhotoIds: ['a'],
      milestones,
    }).milestones).toBeUndefined();
  });

  it('keeps a specific failure and uses the generic line only when nothing came back', () => {
    expect(ideaOutcome({ signedIn: false }).message).toBe('Sign in to make this page.');
    expect(ideaOutcome({ errorBody: { message: 'The layout service is not configured.' } }).message)
      .toBe('The layout service is not configured.');
    expect(ideaOutcome({ data: null, errorBody: null }).message).toBe('The layout could not be made.');
  });

  it('treats a preview url and a layout as ready', () => {
    const outcome = ideaOutcome({
      data: { previewUrl: '/baby/book/ideas/made/1', layout: { frames: [] }, id: '1' },
    });
    expect(outcome.status).toBe('preview');
    expect(outcome.previewUrl).toBe('/baby/book/ideas/made/1');
  });

  it('opens the letter on its own sheet', () => {
    expect(openIdeaDestination('letterAt18')).toBe('letter');
    expect(openIdeaDestination('sameSpotSeries')).toBe('sheet');
    expect(canSubmitIdea({ conceptId: 'letterAt18', selectedIds: [] })).toBe(false);
  });
});

describe('same-spot series', () => {
  const owned = [
    { id: 'm12', month: 12, capturedAt: '2025-12-01' },
    { id: 'm1', month: 1, capturedAt: '2025-01-01' },
    { id: 'm3', month: 3, capturedAt: '2025-03-01' },
    { id: 'm5', month: 5, capturedAt: '2025-05-01' },
    { id: 'm7', month: 7, capturedAt: '2025-07-01' },
    { id: 'm9', month: 9, capturedAt: '2025-09-01' },
  ];

  it('orders frames by month and applies each crop', () => {
    const made = composeBookIdea({
      conceptId: 'sameSpotSeries',
      photos: owned,
      model: { crops: [{ photoId: 'm1', crop: { x: 0.2, y: 0.1, w: 0.5, h: 0.6 } }] },
    });
    expect(made.layout.frames.map((frame) => frame.photoId)).toEqual(['m1', 'm3', 'm5', 'm7', 'm9', 'm12']);
    expect(made.layout.frames[0].crop).toEqual({ x: 0.2, y: 0.1, w: 0.5, h: 0.6 });
    expect(cropFrameStyle(made.layout.frames[0].crop).width).toBe('200%');
  });

  it('keeps a photo with no baby full-frame', () => {
    const made = composeBookIdea({ conceptId: 'sameSpotSeries', photos: owned, model: { crops: [] } });
    expect(made.layout.frames[0].uncropped).toBe(true);
    expect(made.layout.frames[0].crop).toEqual({ x: 0, y: 0, w: 1, h: 1 });
    expect(made.layout.frames[0].note).toMatch(/No baby/);
  });

  it('does not call the model for fewer than 6 photos', () => {
    const job = prepareIdeaJob({
      conceptId: 'sameSpotSeries',
      photoIds: ['a', 'b', 'c', 'd', 'e'],
      ownedPhotos: photos(['a', 'b', 'c', 'd', 'e']),
      hasVisionKey: true,
    });
    expect(job.ok).toBe(false);
    expect(job.callModel).toBe(false);
    expect(canSubmitIdea({ conceptId: 'sameSpotSeries', selectedIds: ['a', 'b', 'c', 'd', 'e'] })).toBe(false);
  });

  it('drops a foreign photo and fails when none belong to this account', () => {
    const mixed = prepareIdeaJob({
      conceptId: 'sameSpotSeries',
      photoIds: [...owned.map((photo) => photo.id), 'foreign'],
      ownedPhotos: owned,
      hasVisionKey: true,
    });
    expect(mixed.ok).toBe(true);
    expect(mixed.photos.map((photo) => photo.id)).not.toContain('foreign');

    const empty = prepareIdeaJob({
      conceptId: 'sameSpotSeries',
      photoIds: ['foreign'],
      ownedPhotos: [],
      hasVisionKey: true,
    });
    expect(empty.ok).toBe(false);
    expect(empty.message).toBe('Those photos are not on this account.');
  });
});

describe('little hands, little feet', () => {
  const owned = photos(['p1', 'p2', 'p3', 'p4']);

  it('turns two crops from one photo into two frames, in the model order', () => {
    const made = composeBookIdea({
      conceptId: 'littleHandsFeet',
      photos: owned,
      model: {
        photos: [{
          photoId: 'p1',
          crops: [
            { x: 0.1, y: 0.1, w: 0.2, h: 0.2, kind: 'hand' },
            { x: 0.5, y: 0.5, w: 0.2, h: 0.2, kind: 'foot' },
          ],
        }],
      },
    });
    const first = made.layout.frames.filter((frame) => frame.photoId === 'p1');
    expect(first.map((frame) => frame.kind)).toEqual(['hand', 'foot']);
  });

  it('keeps a photo with no hands or feet', () => {
    const made = composeBookIdea({
      conceptId: 'littleHandsFeet',
      photos: owned.map((photo) => ({ ...photo, caption: 'sky' })),
      model: { photos: [] },
    });
    expect(made.layout.frames).toHaveLength(4);
    expect(made.layout.frames.every((frame) => frame.uncropped && /Not cropped/.test(frame.note))).toBe(true);
  });

  it('rejects more than 16 photos', () => {
    const ids = Array.from({ length: 17 }, (_, index) => `p${index}`);
    const job = prepareIdeaJob({
      conceptId: 'littleHandsFeet',
      photoIds: ids,
      ownedPhotos: photos(ids),
      hasVisionKey: true,
    });
    expect(job.ok).toBe(false);
    expect(job.message).toBe('Choose at most 16 photos.');
  });

  it('does not need a hands caption once the photo is selected', () => {
    const made = composeBookIdea({
      conceptId: 'littleHandsFeet',
      photos: owned.map((photo) => ({ ...photo, caption: '' })),
      model: { photos: [] },
    });
    expect(made.ok).toBe(true);
    expect(made.layout.frames).toHaveLength(4);
  });
});

describe('then and now', () => {
  it('labels the first selected photo as the parent and the second as the baby', () => {
    const made = composeBookIdea({
      conceptId: 'thenAndNow',
      photos: [{ id: 'parent' }, { id: 'baby' }],
      model: {
        crops: [
          { photoId: 'baby', crop: { x: 0.1, y: 0.1, w: 0.4, h: 0.4 } },
          { photoId: 'parent', crop: { x: 0.2, y: 0.2, w: 0.4, h: 0.4 } },
        ],
      },
    });
    expect(made.layout.frames.map((frame) => frame.role)).toEqual(['parent', 'baby']);
    expect(made.layout.frames.map((frame) => frame.photoId)).toEqual(['parent', 'baby']);
  });

  it('enables the button only for exactly two photos', () => {
    expect(canSubmitIdea({ conceptId: 'thenAndNow', selectedIds: ['a'] })).toBe(false);
    expect(canSubmitIdea({ conceptId: 'thenAndNow', selectedIds: ['a', 'b'] })).toBe(true);
    expect(canSubmitIdea({ conceptId: 'thenAndNow', selectedIds: ['a', 'b', 'c'] })).toBe(false);
  });

  it('requires both photos to belong to this account', () => {
    const job = prepareIdeaJob({
      conceptId: 'thenAndNow',
      photoIds: ['mine', 'theirs'],
      ownedPhotos: [{ id: 'mine' }],
      hasVisionKey: true,
    });
    expect(job.ok).toBe(false);
    expect(job.message).toBe('Both photos need to be on this account.');
  });
});

describe('twelve dreams', () => {
  const owned = photos(['a', 'b', 'c', 'd', 'e', 'f']);

  it('puts sleep-marked photos first and keeps the rest', () => {
    const made = composeBookIdea({
      conceptId: 'sleepGallery',
      photos: owned,
      model: { sleepIds: ['c', 'a'] },
    });
    expect(made.layout.frames.map((frame) => frame.photoId)).toEqual(['a', 'c', 'b', 'd', 'e', 'f']);
    expect(made.layout.frames.slice(0, 2).every((frame) => frame.sleep)).toBe(true);
  });

  it('still shows every photo when none are marked as sleep', () => {
    const made = composeBookIdea({
      conceptId: 'sleepGallery',
      photos: owned.map((photo) => ({ ...photo, caption: 'lunch' })),
      model: { sleepIds: [] },
    });
    expect(made.layout.frames.map((frame) => frame.photoId)).toEqual(owned.map((photo) => photo.id));
  });

  it('rejects more than 12 photos and does not require a sleep caption', () => {
    const ids = Array.from({ length: 13 }, (_, index) => `s${index}`);
    const job = prepareIdeaJob({
      conceptId: 'sleepGallery',
      photoIds: ids,
      ownedPhotos: photos(ids),
      hasVisionKey: true,
    });
    expect(job.message).toBe('Choose at most 12 photos.');
    expect(canSubmitIdea({ conceptId: 'sleepGallery', selectedIds: ids.slice(0, 6) })).toBe(true);
  });
});

describe('first tastes', () => {
  const owned = [
    { id: 'later', capturedAt: '2025-08-01', month: 8 },
    { id: 'sooner', capturedAt: '2025-06-02', month: 6 },
    { id: 'mid', capturedAt: '2025-07-01', month: 7 },
    { id: 'same', capturedAt: '2025-06-02', month: 9 },
  ];

  it('sorts by date, then by month', () => {
    const made = composeBookIdea({ conceptId: 'firstTastes', photos: owned, model: {} });
    expect(made.layout.frames.map((frame) => frame.photoId)).toEqual(['sooner', 'same', 'mid', 'later']);
  });

  it('leaves a busy background as shot when cleanup is not configured', () => {
    const made = composeBookIdea({
      conceptId: 'firstTastes',
      photos: owned,
      model: { photos: [{ photoId: 'sooner', busyBackground: true, crop: { x: 0.1, y: 0.1, w: 0.5, h: 0.5 } }] },
      cleanupAvailable: false,
    });
    expect(made.layout.frames[0].background).toBe('as-shot');
    expect(made.layout.frames[0].note).toMatch(/left as shot/);
  });

  it('records a cleaned path when cleanup is configured', () => {
    const made = composeBookIdea({
      conceptId: 'firstTastes',
      photos: owned,
      model: { photos: [{ photoId: 'sooner', busyBackground: true }] },
      cleanupAvailable: true,
      cleanedById: { sooner: 'cleaned/sooner' },
    });
    expect(made.layout.frames[0].background).toBe('cleaned');
    expect(made.layout.frames[0].cleanedPath).toBe('cleaned/sooner');
  });

  it('does not call the model for fewer than 4 photos', () => {
    const job = prepareIdeaJob({
      conceptId: 'firstTastes',
      photoIds: ['a', 'b', 'c'],
      ownedPhotos: photos(['a', 'b', 'c']),
      hasVisionKey: true,
    });
    expect(job.ok).toBe(false);
    expect(job.callModel).toBe(false);
  });
});

describe('family constellation', () => {
  const owned = photos(['p1', 'p2', 'p3']);

  it('uses the detected baby as the center when that photo was selected', () => {
    const made = composeBookIdea({
      conceptId: 'familyConstellation',
      photos: owned,
      model: { centerId: 'p2' },
    });
    expect(made.layout.centerId).toBe('p2');
    expect(made.layout.frames[0].photoId).toBe('p2');
    expect(made.layout.frames.map((frame) => frame.photoId).sort()).toEqual(['p1', 'p2', 'p3']);
  });

  it('falls back to the first selected photo for an unknown center', () => {
    const made = composeBookIdea({
      conceptId: 'familyConstellation',
      photos: owned,
      model: { centerId: 'missing' },
    });
    expect(made.layout.centerId).toBe('p1');
  });

  it('rejects more than 8 photos', () => {
    const ids = Array.from({ length: 9 }, (_, index) => `f${index}`);
    const job = prepareIdeaJob({
      conceptId: 'familyConstellation',
      photoIds: ids,
      ownedPhotos: photos(ids),
      hasVisionKey: true,
    });
    expect(job.message).toBe('Choose at most 8 photos.');
  });
});

describe('festival firsts', () => {
  const christmas = [{ id: 'day', capturedAt: '2025-12-25', month: 12 }];

  it('suggests Christmas from the date and does not title the page from that hint', () => {
    expect(suggestedOccasionId(christmas)).toBe('christmas');
    expect(visionInstruction('festivalFirsts')).toBeNull();
  });

  it('titles the page with the occasion the parent confirmed', () => {
    const made = composeBookIdea({
      conceptId: 'festivalFirsts',
      photos: christmas,
      occasionId: 'diwali',
    });
    expect(made.layout.title).toBe('Diwali');
    expect(made.layout.occasionId).toBe('diwali');
  });

  it('rejects a missing occasion and an occasion that is not on the list', () => {
    expect(prepareIdeaJob({
      conceptId: 'festivalFirsts',
      photoIds: ['day'],
      ownedPhotos: christmas,
      hasVisionKey: true,
    }).message).toBe('Choose the celebration.');
    expect(prepareIdeaJob({
      conceptId: 'festivalFirsts',
      photoIds: ['day'],
      ownedPhotos: christmas,
      occasionId: 'not-a-festival',
      hasVisionKey: true,
    }).message).toBe('That celebration is not one of the choices.');
    expect(canSubmitIdea({ conceptId: 'festivalFirsts', selectedIds: ['day'], occasionId: '' })).toBe(false);
  });

  it('does not ask the model to name the celebration', () => {
    const job = prepareIdeaJob({
      conceptId: 'festivalFirsts',
      photoIds: ['day'],
      ownedPhotos: christmas,
      occasionId: 'diwali',
      hasVisionKey: false,
    });
    expect(job.ok).toBe(true);
    expect(job.callModel).toBe(false);
  });
});

describe('growth rocket', () => {
  it('sorts points by date and skips a row with no measurement', () => {
    const points = measurementPoints([
      { date: '2025-08-01', weightKg: '7', heightCm: '68' },
      { date: '2025-03-01', weightKg: '', heightCm: '' },
      { date: '2025-01-01', weightKg: '', heightCm: '50' },
    ]);
    expect(points.map((point) => point.date)).toEqual(['2025-01-01', '2025-08-01']);
  });

  it('keeps a blank weight empty', () => {
    const points = measurementPoints([{ date: '2025-01-01', weightKg: '', heightCm: '50' }]);
    expect(points[0].weightKg).toBeNull();
    expect(points[0].heightCm).toBe(50);
  });

  it('attaches a nearby photo and lists one with no near date', () => {
    const made = composeBookIdea({
      conceptId: 'growthChart',
      photos: [
        { id: 'near', capturedAt: '2025-01-03' },
        { id: 'far', capturedAt: '2024-01-01' },
      ],
      milestones: [{ date: '2025-01-01', weightKg: '4', heightCm: '' }],
    });
    expect(made.layout.points[0].photoId).toBe('near');
    expect(made.layout.unmatched).toEqual(['far']);
  });

  it('stays disabled with no measurements', () => {
    expect(canSubmitIdea({
      conceptId: 'growthChart',
      selectedIds: [],
      milestones: [{ date: '', weightKg: '', heightCm: '' }],
    })).toBe(false);
  });
});

describe('alphabet of you', () => {
  const owned = Array.from({ length: 8 }, (_, index) => ({ id: `p${index}` }));

  it('fills eight letters and leaves eighteen empty', () => {
    const made = composeBookIdea({
      conceptId: 'alphabetOfYou',
      photos: owned,
      model: {
        letters: owned.map((photo, index) => ({
          photoId: photo.id,
          letter: String.fromCharCode(65 + index),
          caption: `Word ${index}`,
        })),
      },
    });
    expect(made.layout.letters).toHaveLength(26);
    expect(made.layout.letters.filter((row) => row.photoId)).toHaveLength(8);
    expect(made.layout.letters.filter((row) => !row.photoId)).toHaveLength(18);
  });

  it('gives a repeated letter the next free one', () => {
    const made = composeBookIdea({
      conceptId: 'alphabetOfYou',
      photos: owned,
      model: {
        letters: [
          { photoId: 'p0', letter: 'A', caption: 'Avocado' },
          { photoId: 'p1', letter: 'A', caption: 'Again' },
        ],
      },
    });
    expect(made.layout.letters.find((row) => row.letter === 'A').photoId).toBe('p0');
    expect(made.layout.letters.find((row) => row.letter === 'B').photoId).toBe('p1');
  });

  it('changes a caption on the layout itself', () => {
    const made = composeBookIdea({
      conceptId: 'alphabetOfYou',
      photos: owned,
      model: { letters: [{ photoId: 'p0', letter: 'A', caption: 'Apple' }] },
    });
    const next = editAlphabetLetter(made.layout, { letter: 'A', caption: 'Bath time' });
    expect(next.letters.find((row) => row.letter === 'A').caption).toBe('Bath time');
    expect(made.layout.letters.find((row) => row.letter === 'A').caption).toBe('Apple');
  });

  it('rejects more than 26 photos', () => {
    const ids = Array.from({ length: 27 }, (_, index) => `z${index}`);
    const job = prepareIdeaJob({
      conceptId: 'alphabetOfYou',
      photoIds: ids,
      ownedPhotos: ids.map((id) => ({ id })),
      hasVisionKey: true,
    });
    expect(job.message).toBe('Choose at most 26 photos.');
    expect(canSubmitIdea({ conceptId: 'alphabetOfYou', selectedIds: ids.slice(0, 7) })).toBe(false);
  });
});

describe('vision key', () => {
  it('names a missing layout service before calling it', () => {
    const job = prepareIdeaJob({
      conceptId: 'sameSpotSeries',
      photoIds: photos(['a', 'b', 'c', 'd', 'e', 'f']).map((photo) => photo.id),
      ownedPhotos: photos(['a', 'b', 'c', 'd', 'e', 'f']),
      hasVisionKey: false,
    });
    expect(job.ok).toBe(false);
    expect(job.message).toBe('The layout service is not configured.');
    expect(job.callModel).toBe(false);
  });
});
