import { BOOK_OCCASIONS, detectFestivalFromDate } from '../data/festivalCalendar.js';

/**
 * Turns a parent's choices and a vision model's JSON into one special page.
 * The model is never called from here.
 */

export const IDEA_LIMITS = {
  sameSpotSeries: { min: 6, max: 12 },
  littleHandsFeet: { min: 4, max: 16 },
  thenAndNow: { min: 2, max: 2 },
  sleepGallery: { min: 6, max: 12 },
  firstTastes: { min: 4, max: 20 },
  familyConstellation: { min: 3, max: 8 },
  festivalFirsts: { min: 1, max: 12 },
  growthChart: { min: 0, max: 4 },
  alphabetOfYou: { min: 8, max: 26 },
};

const VISION_CONCEPTS = new Set([
  'sameSpotSeries',
  'littleHandsFeet',
  'thenAndNow',
  'sleepGallery',
  'firstTastes',
  'familyConstellation',
  'alphabetOfYou',
]);

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const FULL_FRAME = { x: 0, y: 0, w: 1, h: 1 };
const NEAR_DAYS = 45;

const VISION_PROMPTS = {
  sameSpotSeries: 'For each photo, return one crop box around the baby, normalized from 0 to 1 as x, y, w, h. JSON shape: {"crops":[{"photoId":"","crop":{"x":0,"y":0,"w":1,"h":1}}]}. Omit a photo when you cannot see a baby.',
  littleHandsFeet: 'Find hands and feet. JSON shape: {"photos":[{"photoId":"","crops":[{"x":0,"y":0,"w":1,"h":1,"kind":"hand"}]}]}. kind is hand or foot. Omit a photo when you find neither.',
  thenAndNow: 'Return a face crop for each photo so the two faces sit at the same height. JSON shape: {"crops":[{"photoId":"","crop":{"x":0,"y":0,"w":1,"h":1}}]}. Do not swap the people.',
  sleepGallery: 'Say which photos show a sleeping child. JSON shape: {"sleepIds":[""]}. Include only ids from the list you were given.',
  firstTastes: 'Order is decided by the app. Return a tighter crop where the background is busy. JSON shape: {"photos":[{"photoId":"","crop":{"x":0,"y":0,"w":1,"h":1},"busyBackground":false}]}. Do not invent food names.',
  familyConstellation: 'Pick the baby as centerId when you can see a baby, and a face crop for every photo. JSON shape: {"centerId":"","crops":[{"photoId":"","crop":{"x":0,"y":0,"w":1,"h":1}}]}. Do not add a person who is not in a photo.',
  alphabetOfYou: 'Give each photo one capital letter and a short caption. Use each letter once. JSON shape: {"letters":[{"photoId":"","letter":"A","caption":""}]}.',
};

export function openIdeaDestination(ideaId) {
  return ideaId === 'letterAt18' ? 'letter' : 'sheet';
}

export function visionInstruction(conceptId) {
  return VISION_PROMPTS[conceptId] || null;
}

export function occasionById(id) {
  return BOOK_OCCASIONS.find((occasion) => occasion.id === id) || null;
}

/** A date may suggest a celebration. It does not title the page. */
export function suggestedOccasionId(photos = []) {
  for (const photo of photos) {
    const fest = detectFestivalFromDate(photo?.capturedAt);
    if (fest?.id) return fest.id;
  }
  return null;
}

export function ideaInvokeBody({
  conceptId,
  matchedPhotoIds = [],
  occasionId,
  milestones,
  babyProfileId,
} = {}) {
  const body = {
    conceptId,
    matchedPhotoIds,
    babyProfileId: babyProfileId || null,
  };
  if (conceptId === 'festivalFirsts') body.occasionId = occasionId || null;
  if (conceptId === 'growthChart') body.milestones = milestones || [];
  return body;
}

export function ideaOutcome({ data, errorBody, signedIn = true } = {}) {
  if (!signedIn) return { status: 'failed', message: 'Sign in to make this page.' };
  const message = data?.message
    || errorBody?.message
    || (typeof errorBody?.error === 'string' ? errorBody.error : '');
  if (data?.previewUrl && data?.layout) {
    return {
      status: 'preview',
      previewUrl: data.previewUrl,
      layout: data.layout,
      message: message || 'Your preview is ready.',
      id: data.id,
    };
  }
  if (message) return { status: 'failed', message };
  return { status: 'failed', message: 'The layout could not be made.' };
}

export function parseModelContent(text) {
  const raw = String(text || '').trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end < start) return {};
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function cropFrameStyle(crop) {
  const box = crop && crop.w > 0 && crop.h > 0 ? crop : FULL_FRAME;
  return {
    width: `${100 / box.w}%`,
    height: `${100 / box.h}%`,
    marginLeft: `${(-100 * box.x) / box.w}%`,
    marginTop: `${(-100 * box.y) / box.h}%`,
  };
}

function optionalNumber(value) {
  if (value === '' || value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function measurementPoints(milestones) {
  return (milestones || [])
    .map((row) => ({
      date: String(row?.date || '').slice(0, 10),
      weightKg: optionalNumber(row?.weightKg),
      heightCm: optionalNumber(row?.heightCm),
      note: String(row?.note || ''),
    }))
    .filter((row) => row.date && (row.weightKg != null || row.heightCm != null))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function validateIdeaRequest({ conceptId, photoIds = [], occasionId, milestones } = {}) {
  if (conceptId === 'letterAt18') {
    return { ok: false, message: 'The letter is written on its own page.' };
  }
  const limit = IDEA_LIMITS[conceptId];
  if (!limit) return { ok: false, message: 'That page is not one of the special pages.' };

  if (conceptId === 'growthChart') {
    if (!measurementPoints(milestones).length) {
      return { ok: false, message: 'Add a date and a weight or a height.' };
    }
    if (photoIds.length > limit.max) return { ok: false, message: 'Choose at most 4 photos.' };
    return { ok: true };
  }

  if (conceptId === 'festivalFirsts') {
    if (!occasionId) return { ok: false, message: 'Choose the celebration.' };
    if (!occasionById(occasionId)) return { ok: false, message: 'That celebration is not one of the choices.' };
  }

  if (conceptId === 'thenAndNow' && photoIds.length !== 2) {
    return { ok: false, message: 'Choose exactly 2 photos.' };
  }

  if (photoIds.length < limit.min) return { ok: false, message: `Choose at least ${limit.min} photos.` };
  if (photoIds.length > limit.max) return { ok: false, message: `Choose at most ${limit.max} photos.` };
  return { ok: true };
}

export function canSubmitIdea({
  conceptId,
  selectedIds = [],
  occasionId,
  milestones,
  creationType,
} = {}) {
  if (conceptId === 'letterAt18' || creationType === 'text-based') return false;
  return validateIdeaRequest({
    conceptId,
    photoIds: selectedIds,
    occasionId,
    milestones,
  }).ok;
}

export function keepOwnedPhotos(requestedIds = [], ownedPhotos = []) {
  const byId = new Map((ownedPhotos || []).map((photo) => [photo.id, photo]));
  const owned = [];
  const seen = new Set();
  for (const id of requestedIds || []) {
    if (seen.has(id)) continue;
    const photo = byId.get(id);
    if (!photo) continue;
    seen.add(id);
    owned.push(photo);
  }
  return owned;
}

export function prepareIdeaJob({
  conceptId,
  photoIds = [],
  ownedPhotos = [],
  occasionId,
  milestones,
  hasVisionKey = false,
} = {}) {
  if (conceptId === 'letterAt18') {
    return { ok: false, message: 'The letter is written on its own page.' };
  }

  const requested = Array.isArray(photoIds) ? photoIds : [];
  const owned = keepOwnedPhotos(requested, ownedPhotos);

  if (conceptId === 'thenAndNow' && requested.some((id) => !owned.some((photo) => photo.id === id))) {
    return { ok: false, message: 'Both photos need to be on this account.' };
  }

  if (requested.length > 0 && owned.length === 0 && conceptId !== 'growthChart') {
    return { ok: false, message: 'Those photos are not on this account.' };
  }

  const check = validateIdeaRequest({
    conceptId,
    photoIds: owned.map((photo) => photo.id),
    occasionId,
    milestones,
  });
  if (!check.ok) return { ok: false, message: check.message, callModel: false };

  const callModel = VISION_CONCEPTS.has(conceptId);
  if (callModel && !hasVisionKey) {
    return { ok: false, message: 'The layout service is not configured.', callModel: false };
  }

  return { ok: true, photos: owned, callModel };
}

function clampCrop(box) {
  if (!box || typeof box !== 'object') return null;
  const x = Number(box.x);
  const y = Number(box.y);
  const w = Number(box.w);
  const h = Number(box.h);
  if (![x, y, w, h].every((n) => Number.isFinite(n))) return null;
  if (w <= 0 || h <= 0) return null;
  const left = Math.min(Math.max(x, 0), 0.99);
  const top = Math.min(Math.max(y, 0), 0.99);
  return {
    x: left,
    y: top,
    w: Math.min(Math.max(w, 0.01), 1 - left),
    h: Math.min(Math.max(h, 0.01), 1 - top),
  };
}

function byMonth(photos) {
  return [...photos].sort((a, b) => {
    const am = a.month ?? 99;
    const bm = b.month ?? 99;
    if (am !== bm) return am - bm;
    return String(a.capturedAt || '').localeCompare(String(b.capturedAt || ''));
  });
}

function byDateThenMonth(photos) {
  return [...photos].sort((a, b) => {
    const ad = String(a.capturedAt || '');
    const bd = String(b.capturedAt || '');
    if (ad !== bd) return ad.localeCompare(bd);
    return (a.month ?? 99) - (b.month ?? 99);
  });
}

function monthLabel(photo) {
  return photo?.month ? String(photo.month) : '';
}

function cropsByPhoto(model) {
  const map = new Map();
  for (const item of model?.crops || []) {
    if (item?.photoId) map.set(item.photoId, item);
  }
  return map;
}

function frameFromCrop(photo, crop, extra = {}) {
  if (!crop) {
    return {
      photoId: photo.id,
      crop: { ...FULL_FRAME },
      uncropped: true,
      label: monthLabel(photo),
      ...extra,
    };
  }
  return {
    photoId: photo.id,
    crop: { ...crop },
    uncropped: false,
    label: monthLabel(photo),
    ...extra,
  };
}

function composeSameSpot(photos, model) {
  const crops = cropsByPhoto(model);
  const frames = byMonth(photos).map((photo) => {
    const crop = clampCrop(crops.get(photo.id)?.crop);
    return frameFromCrop(photo, crop, crop ? {} : { note: 'No baby was found in this photo.' });
  });
  return { conceptId: 'sameSpotSeries', layout: 'series', frames };
}

function composeHands(photos, model) {
  const groups = new Map();
  for (const item of model?.photos || []) {
    if (item?.photoId) groups.set(item.photoId, item.crops || []);
  }
  const frames = [];
  for (const photo of photos) {
    const crops = (groups.get(photo.id) || []).map((box) => {
      const crop = clampCrop(box);
      return crop ? { crop, kind: box.kind === 'foot' ? 'foot' : 'hand' } : null;
    }).filter(Boolean);
    if (!crops.length) {
      frames.push(frameFromCrop(photo, null, { note: 'Not cropped' }));
    } else {
      crops.forEach(({ crop, kind }) => {
        frames.push(frameFromCrop(photo, crop, { kind, label: kind }));
      });
    }
  }
  return { conceptId: 'littleHandsFeet', layout: 'quad', frames };
}

function composeThenNow(photos, model) {
  const crops = cropsByPhoto(model);
  const roles = ['parent', 'baby'];
  const labels = ['Then', 'Now'];
  const frames = photos.slice(0, 2).map((photo, index) => {
    const crop = clampCrop(crops.get(photo.id)?.crop);
    return frameFromCrop(photo, crop, {
      role: roles[index],
      label: labels[index],
      note: crop ? undefined : 'No face was found in this photo.',
    });
  });
  return { conceptId: 'thenAndNow', layout: 'pair', frames };
}

function composeSleep(photos, model) {
  const sleepIds = new Set(model?.sleepIds || []);
  for (const item of model?.photos || []) {
    if (item?.sleep && item.photoId) sleepIds.add(item.photoId);
  }
  const sleeping = photos.filter((photo) => sleepIds.has(photo.id));
  const rest = photos.filter((photo) => !sleepIds.has(photo.id));
  const frames = [...sleeping, ...rest].map((photo) => frameFromCrop(photo, FULL_FRAME, {
    uncropped: false,
    sleep: sleepIds.has(photo.id),
  }));
  return { conceptId: 'sleepGallery', layout: 'night', frames };
}

function composeTastes(photos, model, { cleanupAvailable, cleanedById }) {
  const details = new Map();
  for (const item of model?.photos || []) {
    if (item?.photoId) details.set(item.photoId, item);
  }
  const frames = byDateThenMonth(photos).map((photo) => {
    const detail = details.get(photo.id) || {};
    const crop = clampCrop(detail.crop);
    const frame = frameFromCrop(photo, crop);
    if (!detail.busyBackground) {
      frame.background = 'as-shot';
      return frame;
    }
    const cleanedPath = cleanedById?.[photo.id];
    if (cleanupAvailable && cleanedPath) {
      frame.background = 'cleaned';
      frame.cleanedPath = cleanedPath;
      return frame;
    }
    frame.background = 'as-shot';
    frame.note = 'The background was left as shot.';
    return frame;
  });
  return { conceptId: 'firstTastes', layout: 'trio', frames };
}

function composeFamily(photos, model) {
  const crops = cropsByPhoto(model);
  const known = new Set(photos.map((photo) => photo.id));
  const centerId = known.has(model?.centerId) ? model.centerId : photos[0].id;
  const ordered = [
    photos.find((photo) => photo.id === centerId),
    ...photos.filter((photo) => photo.id !== centerId),
  ];
  const frames = ordered.map((photo) => {
    const crop = clampCrop(crops.get(photo.id)?.crop);
    return frameFromCrop(photo, crop, {
      center: photo.id === centerId,
      note: crop ? undefined : 'No face was found in this photo.',
    });
  });
  return { conceptId: 'familyConstellation', layout: 'orbit', centerId, frames };
}

function composeFestival(photos, occasionId) {
  const occasion = occasionById(occasionId);
  const frames = byDateThenMonth(photos).map((photo) => frameFromCrop(photo, FULL_FRAME, { uncropped: false }));
  return {
    conceptId: 'festivalFirsts',
    layout: 'feature',
    title: occasion?.name || '',
    occasionId,
    frames,
  };
}

function dayDistance(a, b) {
  const left = Date.parse(`${String(a).slice(0, 10)}T00:00:00Z`);
  const right = Date.parse(`${String(b).slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(left) || !Number.isFinite(right)) return Infinity;
  return Math.abs(left - right) / 86400000;
}

function composeGrowth(photos, milestones) {
  const points = measurementPoints(milestones);
  const used = new Set();
  const plotted = points.map((point) => {
    let best = null;
    let bestDays = NEAR_DAYS;
    for (const photo of photos) {
      if (used.has(photo.id)) continue;
      const days = dayDistance(point.date, photo.capturedAt);
      if (days <= bestDays) {
        best = photo;
        bestDays = days;
      }
    }
    if (best) used.add(best.id);
    return { ...point, photoId: best?.id || null };
  });
  const unmatched = photos.filter((photo) => !used.has(photo.id)).map((photo) => photo.id);
  const frames = plotted.filter((point) => point.photoId).map((point) => ({
    photoId: point.photoId,
    crop: FULL_FRAME,
    uncropped: false,
    label: point.date,
  }));
  return { conceptId: 'growthChart', layout: 'chart', points: plotted, unmatched, frames };
}

function takeLetter(preferred, used) {
  const letter = String(preferred || '').trim().toUpperCase().slice(0, 1);
  if (ALPHABET.includes(letter) && !used.has(letter)) return letter;
  return ALPHABET.find((item) => !used.has(item)) || null;
}

function composeAlphabet(photos, model) {
  const byPhoto = new Map();
  for (const row of model?.letters || []) {
    if (row?.photoId && !byPhoto.has(row.photoId)) byPhoto.set(row.photoId, row);
  }
  const used = new Set();
  const assigned = [];
  for (const photo of photos) {
    const row = byPhoto.get(photo.id) || {};
    const letter = takeLetter(row.letter, used);
    if (!letter) break;
    used.add(letter);
    assigned.push({
      letter,
      photoId: photo.id,
      caption: String(row.caption || '').slice(0, 80),
    });
  }
  const letters = ALPHABET.map((letter) => (
    assigned.find((row) => row.letter === letter) || { letter, photoId: null, caption: '' }
  ));
  return {
    conceptId: 'alphabetOfYou',
    layout: 'alphabet',
    letters,
    frames: assigned.map((row) => ({
      photoId: row.photoId,
      crop: FULL_FRAME,
      uncropped: false,
      label: row.letter,
      caption: row.caption,
    })),
  };
}

export function composeBookIdea({
  conceptId,
  photos = [],
  model = {},
  occasionId,
  milestones,
  cleanupAvailable = false,
  cleanedById = {},
} = {}) {
  const check = validateIdeaRequest({
    conceptId,
    photoIds: photos.map((photo) => photo.id),
    occasionId,
    milestones,
  });
  if (!check.ok) return check;

  let layout;
  if (conceptId === 'sameSpotSeries') layout = composeSameSpot(photos, model);
  else if (conceptId === 'littleHandsFeet') layout = composeHands(photos, model);
  else if (conceptId === 'thenAndNow') layout = composeThenNow(photos, model);
  else if (conceptId === 'sleepGallery') layout = composeSleep(photos, model);
  else if (conceptId === 'firstTastes') layout = composeTastes(photos, model, { cleanupAvailable, cleanedById });
  else if (conceptId === 'familyConstellation') layout = composeFamily(photos, model);
  else if (conceptId === 'festivalFirsts') layout = composeFestival(photos, occasionId);
  else if (conceptId === 'growthChart') layout = composeGrowth(photos, milestones);
  else if (conceptId === 'alphabetOfYou') layout = composeAlphabet(photos, model);
  else return { ok: false, message: 'That page is not one of the special pages.' };

  return { ok: true, layout };
}

/** A caption or photo change on the alphabet page. No model call. */
export function editAlphabetLetter(layout, { letter, caption, photoId } = {}) {
  const key = String(letter || '').toUpperCase();
  let letters = (layout?.letters || []).map((row) => ({ ...row }));
  if (photoId) {
    letters = letters.map((row) => (
      row.photoId === photoId && row.letter !== key ? { ...row, photoId: null } : row
    ));
  }
  letters = letters.map((row) => {
    if (row.letter !== key) return row;
    const next = { ...row };
    if (caption !== undefined) next.caption = String(caption);
    if (photoId !== undefined) next.photoId = photoId || null;
    return next;
  });
  return { ...layout, letters };
}
