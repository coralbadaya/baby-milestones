import { BOOK_CHAPTERS } from '../data/bookChapters.js';
import { isStandInName } from '../data/defaultMonthStories.js';
import { monthPhotos, photoAlt } from './bookSamples.js';
import { resolveMonthStory } from './storyDrafts.js';

/**
 * Sending the year to Lullabook, the book studio at book.yarntrails.com.
 *
 * Yarn Trails saves a snapshot of the book (its months, the parent's own
 * photos as links that expire, and its stories) under a one-time code, then
 * opens Lullabook with that code. Lullabook trades the code for the snapshot
 * once (`redeem_lullabook_handoff`) and builds a first-year book from it.
 * The code carries the book, not the login: Lullabook knows the parent from
 * the sign-in both sites share (utils/sharedAuthStorage.js). Sample photos
 * never go; sample stories go only when the parent says so.
 */

// Lullabook on Vercel. (Its Cloudflare address, *.workers.dev, is throttled on some Indian networks.)
export const LULLABOOK_URL = (import.meta.env?.VITE_LULLABOOK_URL || 'https://book.yarntrails.com').replace(/\/+$/, '');
export const HANDOFF_VERSION = 1;
/** Photo links last a day: long enough to finish the import, short enough not to linger. */
export const HANDOFF_PHOTO_SECONDS = 24 * 60 * 60;
export const MAX_PHOTOS_PER_MONTH = 8;
/** A photo kept as text in the row itself (an older upload) goes only when small. */
const MAX_INLINE_PHOTO = 700_000;

const storyText = (story) => ({
  title: String(story?.title || '').slice(0, 120),
  pages: (story?.pages || [])
    .map((page) => String(page?.text || '').trim())
    .filter(Boolean)
    .slice(0, 12),
});

/**
 * What the Print tab shows before sending: months, photos and stories that will go.
 */
export function handoffSummary({ photos = [], stories = [], drafts = [], includeSamples = true }) {
  let months = 0;
  let photoCount = 0;
  let own = 0;
  let samples = 0;
  const thumbs = [];
  for (const { month } of BOOK_CHAPTERS) {
    const mine = monthPhotos(photos, month).slice(0, MAX_PHOTOS_PER_MONTH);
    const { kind } = resolveMonthStory({ month, stories, drafts });
    const hasOwn = kind !== 'default';
    if (hasOwn) own += 1;
    else if (includeSamples) samples += 1;
    if (mine.length || hasOwn || includeSamples) months += 1;
    photoCount += mine.length;
    // The three cards show the next photos, cover first, from any month.
    for (const photo of mine) {
      if (thumbs.length >= 3) break;
      if (photo.data_url) thumbs.push({ src: photo.data_url, month });
    }
  }
  return { months, photos: photoCount, ownStories: own, sampleStories: samples, thumbs };
}

/**
 * The snapshot Lullabook receives.
 *
 * @param {{
 *   babyName?: string, birthDate?: string|null,
 *   photos?: object[], stories?: object[], drafts?: object[],
 *   includeSamples?: boolean,
 *   photoUrl: (photo: object) => Promise<string|null>,
 * }} input
 */
export async function buildHandoffPayload({
  babyName = '',
  birthDate = null,
  photos = [],
  stories = [],
  drafts = [],
  includeSamples = true,
  photoUrl,
}) {
  const months = [];
  for (const chapter of BOOK_CHAPTERS) {
    const { month } = chapter;
    const mine = monthPhotos(photos, month).slice(0, MAX_PHOTOS_PER_MONTH);
    const urls = await Promise.all(mine.map((photo) => photoUrl(photo)));
    const shared = mine
      .map((photo, i) => ({ url: urls[i], alt: photoAlt(photo, month) }))
      .filter((photo) => typeof photo.url === 'string' && photo.url);

    const { story, kind } = resolveMonthStory({ month, stories, drafts, babyName });
    const sendStory = kind !== 'default' || includeSamples;

    months.push({
      month,
      title: chapter.title,
      caption: chapter.caption,
      photos: shared,
      story: sendStory ? { ...storyText(story), sample: kind === 'default' } : null,
    });
  }

  return {
    v: HANDOFF_VERSION,
    source: 'yarntrails',
    baby: {
      // A stand-in ("Your baby") is sent as no name, so the book is not titled "Your’s first year".
      name: isStandInName(babyName) ? '' : String(babyName || '').trim().slice(0, 60),
      birthDate: /^\d{4}-\d{2}-\d{2}$/.test(String(birthDate || '').slice(0, 10)) ? String(birthDate).slice(0, 10) : null,
    },
    months,
  };
}

/** A link Lullabook can fetch for this photo: a fresh signed link, or a small inline copy. */
export function makePhotoUrl(supabase, createSignedUrl) {
  return async (photo) => {
    if (photo?.storage_path) {
      return createSignedUrl(supabase, 'album-photos', photo.storage_path, HANDOFF_PHOTO_SECONDS);
    }
    const url = photo?.data_url;
    if (typeof url !== 'string') return null;
    if (url.startsWith('data:image/')) return url.length <= MAX_INLINE_PHOTO ? url : null;
    return url.startsWith('https://') ? url : null;
  };
}

/** The Lullabook address that collects a hand-off. (Lullabook uses real paths; old `#/` links still work there.) */
export function lullabookImportUrl(code, base = LULLABOOK_URL) {
  return `${base}/import?code=${encodeURIComponent(code)}`;
}

/** The Lullabook address of a book that already exists. Opening it does not make a copy. */
export function lullabookBookUrl(id, base = LULLABOOK_URL) {
  return `${base}/book/${encodeURIComponent(id)}`;
}

const PREVIEW_EXT = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

function previewExt(mime) {
  const key = String(mime || '').split(';')[0].trim().toLowerCase();
  return PREVIEW_EXT[key] || 'jpg';
}

/** Up to three photos from a book: the cover first, then the pages after it. */
export function bookPreviews(doc) {
  if (!doc || typeof doc !== 'object') return [];
  const media = Array.isArray(doc.media) ? doc.media : [];
  const byId = new Map();
  for (const item of media) {
    if (item && typeof item.id === 'string') byId.set(item.id, item);
  }
  const ids = [];
  const push = (id) => {
    if (typeof id !== 'string' || !id || ids.includes(id) || ids.length >= 3) return;
    const item = byId.get(id);
    if (item?.kind && item.kind !== 'image') return;
    ids.push(id);
  };
  for (const page of Array.isArray(doc.pages) ? doc.pages : []) {
    if (ids.length >= 3) break;
    if (page?.background?.mediaId) push(page.background.mediaId);
    for (const el of page?.elements || []) push(el?.mediaId);
  }
  if (!ids.length) {
    for (const item of media) push(item?.id);
  }
  return ids.map((id) => ({ id, ext: previewExt(byId.get(id)?.mime) }));
}

/** Where a book's thumbnail lives in the lullabook bucket. */
export function lullabookThumbPath(userId, bookId, preview) {
  return `${userId}/${bookId}/${preview.id}/thumb.${preview.ext || 'jpg'}`;
}

/**
 * Books from `lullabook_pull`: kept books only, never a removal or a sample.
 * A sample title ends in "· sample". `rev` is what a delete must send back.
 * @param {unknown} rows
 * @returns {{ id: string, title: string, rev: number, previews: { id: string, ext: string }[] }[]}
 */
export function booksFromPull(rows) {
  if (!Array.isArray(rows)) return [];
  const books = [];
  for (const row of rows) {
    if (!row || row.kind !== 'book' || row.removed) continue;
    const id = typeof row.id === 'string' ? row.id.trim() : '';
    const title = typeof row.doc?.title === 'string' ? row.doc.title.trim() : '';
    if (!id || !title || /· sample$/.test(title)) continue;
    const rev = Number(row.rev);
    books.push({
      id,
      title,
      rev: Number.isFinite(rev) ? rev : 0,
      previews: bookPreviews(row.doc),
    });
  }
  return books;
}

/** The remove call answers with JSON, sometimes as text. */
function removalAnswer(data) {
  let row = data;
  if (typeof row === 'string') {
    try { row = JSON.parse(row); } catch { return null; }
  }
  if (Array.isArray(row)) row = row[0];
  if (!row || typeof row !== 'object') return null;
  const rev = Number(row.rev);
  return {
    applied: row.applied === true,
    rev: Number.isFinite(rev) ? rev : null,
    gone: row.doc == null,
  };
}

/**
 * Remove a book from this account.
 * The server keeps the book when the revision on this page is no longer current.
 * One more try uses the revision it just reported. A book that is already gone counts as deleted.
 */
export async function removeLullabookBook(supabase, book) {
  const ask = async (rev) => {
    const { data, error } = await supabase.rpc('lullabook_remove', {
      p_kind: 'book',
      p_id: book.id,
      p_base_rev: rev,
    });
    if (error) return { ok: false };
    const answer = removalAnswer(data);
    if (!answer) return { ok: false };
    if (answer.applied || answer.gone) return { ok: true };
    return { ok: false, rev: answer.rev };
  };

  try {
    const sent = Number.isFinite(Number(book.rev)) ? Number(book.rev) : 0;
    const first = await ask(sent);
    if (first.ok) return { ok: true };
    if (first.rev == null || first.rev === sent) return { ok: false };
    const second = await ask(first.rev);
    return { ok: second.ok === true };
  } catch {
    return { ok: false };
  }
}

/** This account's books in Lullabook. An empty list when the pull cannot be read. */
export async function listLullabookBooks(supabase) {
  try {
    const { data, error } = await supabase.rpc('lullabook_pull', { p_since: null });
    if (error) return [];
    return booksFromPull(data);
  } catch {
    return [];
  }
}

/**
 * Save the snapshot and return the address to open. Needs a signed-in parent.
 * `create_lullabook_handoff` stores it in the `lullabook` schema as the
 * signed-in user, so that schema never has to be opened to the API.
 *
 * @returns {Promise<{ ok: true, url: string } | { ok: false, error: string }>}
 */
export async function createLullabookHandoff({ supabase, userId, babyProfileId = null, payload }) {
  if (!userId) return { ok: false, error: 'Sign in to send your album.' };
  const { data: code, error } = await supabase.rpc('create_lullabook_handoff', {
    p_baby_profile_id: babyProfileId,
    p_payload: payload,
  });
  if (error || typeof code !== 'string' || !code) {
    return { ok: false, error: 'Your album could not be packed for the album studio. Please try again.' };
  }
  return { ok: true, url: lullabookImportUrl(code) };
}
