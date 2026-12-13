import { describe, expect, it } from 'vitest';
import {
  bookPreviews,
  booksFromPull,
  buildHandoffPayload,
  handoffSummary,
  lullabookBookUrl,
  lullabookImportUrl,
  lullabookThumbPath,
  makePhotoUrl,
  removeLullabookBook,
} from './lullabookHandoff';

const photo = (id, month, extra = {}) => ({
  id,
  photo_month: month,
  storage_path: `u/${id}.jpg`,
  data_url: `https://cdn.example/${id}`,
  created_at: '2026-01-01',
  ...extra,
});

const photoUrl = async (p) => `https://signed.example/${p.id}`;

describe('buildHandoffPayload', () => {
  it('sends all twelve months in order, with the parent’s own photos and stories', async () => {
    const payload = await buildHandoffPayload({
      babyName: 'Mia',
      birthDate: '2026-02-03T00:00:00Z',
      photos: [photo('a', 3), photo('b', 3), photo('c', 7)],
      stories: [{ id: 's', title: 'Saved', story_month: 3, pages: [{ text: ' One ' }, { text: '' }, { text: 'Two' }] }],
      includeSamples: false,
      photoUrl,
    });
    expect(payload.v).toBe(1);
    expect(payload.baby).toEqual({ name: 'Mia', birthDate: '2026-02-03' });
    expect(payload.months.map((m) => m.month)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(payload.months[2].photos.map((p) => p.url)).toEqual(['https://signed.example/a', 'https://signed.example/b']);
    expect(payload.months[2].story).toEqual({ title: 'Saved', pages: ['One', 'Two'], sample: false });
    expect(payload.months[6].photos).toHaveLength(1);
    // No sample stories were asked for.
    expect(payload.months[0].story).toBeNull();
  });

  it('fills empty months with their sample story when asked, marked as a sample', async () => {
    const payload = await buildHandoffPayload({ babyName: 'Mia', includeSamples: true, photoUrl });
    expect(payload.months[0].story.sample).toBe(true);
    expect(payload.months[0].story.pages.join(' ')).toContain('Mia');
    // Sample photos are never sent.
    expect(payload.months.every((m) => m.photos.length === 0)).toBe(true);
  });

  it('drops photos it could not make a link for', async () => {
    const payload = await buildHandoffPayload({
      photos: [photo('a', 1), photo('b', 1)],
      includeSamples: false,
      photoUrl: async (p) => (p.id === 'a' ? null : 'https://signed.example/b'),
    });
    expect(payload.months[0].photos).toEqual([{ url: 'https://signed.example/b', alt: 'Photo from month 1' }]);
  });
});

describe('the baby’s name', () => {
  it('sends a stand-in name as no name', async () => {
    const payload = await buildHandoffPayload({ babyName: 'Your baby', includeSamples: false, photoUrl });
    expect(payload.baby.name).toBe('');
    // Samples, if asked for, still read naturally.
    const withSamples = await buildHandoffPayload({ babyName: 'Your baby', includeSamples: true, photoUrl });
    expect(withSamples.months[0].story.pages.join(' ')).toContain('Our little one');
  });
});

describe('makePhotoUrl', () => {
  it('signs stored photos for a day, and sends only small inline ones', async () => {
    const calls = [];
    const url = makePhotoUrl('client', async (...args) => { calls.push(args); return 'https://signed'; });
    expect(await url({ storage_path: 'x.jpg' })).toBe('https://signed');
    expect(calls[0]).toEqual(['client', 'album-photos', 'x.jpg', 86400]);
    expect(await url({ data_url: 'data:image/jpeg;base64,abc' })).toBe('data:image/jpeg;base64,abc');
    expect(await url({ data_url: `data:image/jpeg;base64,${'a'.repeat(800_000)}` })).toBeNull();
    expect(await url({ data_url: 'http://insecure' })).toBeNull();
  });
});

describe('handoffSummary', () => {
  it('counts what will go', () => {
    const summary = handoffSummary({ photos: [photo('a', 2)], stories: [], drafts: [], includeSamples: false });
    expect(summary).toMatchObject({ months: 1, photos: 1, ownStories: 0, sampleStories: 0 });
    expect(summary.thumbs).toEqual([{ src: 'https://cdn.example/a', month: 2 }]);
    expect(handoffSummary({ includeSamples: true })).toMatchObject({ months: 12, sampleStories: 12 });
  });

  it('fills the three cards from the next photos, even in one month', () => {
    const summary = handoffSummary({
      photos: [photo('a', 4), photo('b', 4), photo('c', 4), photo('d', 4)],
      includeSamples: false,
    });
    expect(summary.photos).toBe(4);
    expect(summary.thumbs.map((thumb) => thumb.src)).toEqual([
      'https://cdn.example/a',
      'https://cdn.example/b',
      'https://cdn.example/c',
    ]);
  });
});

describe('booksFromPull', () => {
  it('keeps book titles and drops removals and samples', () => {
    const rows = [
      { kind: 'book', id: 'b1', removed: false, doc: { title: 'Mia’s first year' } },
      { kind: 'book', id: 'gone', removed: true, doc: { title: 'Old book' } },
      { kind: 'book', id: 'sample', doc: { title: 'A year of firsts · sample' } },
      { kind: 'kid', id: 'k1', doc: { title: 'Mia' } },
      { kind: 'book', id: 'b2', doc: { title: '  The second year  ' } },
    ];
    expect(booksFromPull(rows)).toEqual([
      { id: 'b1', title: 'Mia’s first year', rev: 0, previews: [] },
      { id: 'b2', title: 'The second year', rev: 0, previews: [] },
    ]);
    expect(booksFromPull(null)).toEqual([]);
    expect(lullabookBookUrl('b1', 'https://book.example')).toBe('https://book.example/#/book/b1');
  });

  it('keeps the next three photos for the preview on this screen', () => {
    const doc = {
      title: 'Mia’s first year',
      pages: [
        { background: { mediaId: 'cover' }, elements: [{ mediaId: 'frame' }] },
        { elements: [{ mediaId: 'later' }, { mediaId: 'voice', kind: 'audio' }] },
      ],
      media: [
        { id: 'cover', kind: 'image', mime: 'image/jpeg' },
        { id: 'frame', kind: 'image', mime: 'image/png' },
        { id: 'later', kind: 'image', mime: 'image/webp' },
        { id: 'voice', kind: 'audio', mime: 'audio/mpeg' },
        { id: 'spare', kind: 'image', mime: 'image/jpeg' },
      ],
    };
    expect(bookPreviews(doc)).toEqual([
      { id: 'cover', ext: 'jpg' },
      { id: 'frame', ext: 'png' },
      { id: 'later', ext: 'webp' },
    ]);
    expect(lullabookThumbPath('user-1', 'b1', { id: 'cover', ext: 'jpg' })).toBe('user-1/b1/cover/thumb.jpg');
    expect(booksFromPull([{ kind: 'book', id: 'b1', rev: 4, doc }])).toEqual([
      { id: 'b1', title: 'Mia’s first year', rev: 4, previews: bookPreviews(doc) },
    ]);
  });
});

describe('removeLullabookBook', () => {
  function client(answers) {
    const revs = [];
    return {
      revs,
      rpc: async (_name, args) => {
        revs.push(args.p_base_rev);
        return answers[revs.length - 1] ?? answers.at(-1);
      },
    };
  }

  it('deletes when the revision on the page is still current', async () => {
    const supabase = client([{ data: { applied: true, rev: 5, doc: null }, error: null }]);
    expect(await removeLullabookBook(supabase, { id: 'b1', rev: 4 })).toEqual({ ok: true });
    expect(supabase.revs).toEqual([4]);
  });

  it('deletes again with the revision the server just reported', async () => {
    const supabase = client([
      { data: { applied: false, rev: 7, doc: { title: 'Siya’s first year' } }, error: null },
      { data: { applied: true, rev: 8, doc: null }, error: null },
    ]);
    expect(await removeLullabookBook(supabase, { id: 'b1', rev: 0 })).toEqual({ ok: true });
    expect(supabase.revs).toEqual([0, 7]);
  });

  it('treats a book that is already gone as deleted', async () => {
    const supabase = client([{ data: { applied: false, rev: 3, doc: null }, error: null }]);
    expect(await removeLullabookBook(supabase, { id: 'b1', rev: 2 })).toEqual({ ok: true });
    expect(supabase.revs).toEqual([2]);
  });

  it('stops when the server refuses the call', async () => {
    const supabase = client([{ data: null, error: { message: 'not signed in' } }]);
    expect(await removeLullabookBook(supabase, { id: 'b1', rev: 2 })).toEqual({ ok: false });
  });
});

describe('lullabookImportUrl', () => {
  it('opens the import screen with the code', () => {
    expect(lullabookImportUrl('abc-1', 'https://book.example')).toBe('https://book.example/#/import?code=abc-1');
  });
});
