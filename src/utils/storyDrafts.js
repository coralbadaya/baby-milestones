import { defaultMonthStory } from '../data/defaultMonthStories.js';
import { clampBookMonth } from './bookStoryMonth.js';

/**
 * Month stories a parent edited while signed out. They stay in this browser
 * until the parent signs in, when they are saved to the account and removed.
 *
 * Shape: { [childKey]: { [month]: { title, pages: [{ type, text }], updatedAt } } }
 * where childKey is the child's profile id, or "local" with no profile.
 */
export const STORY_DRAFTS_KEY = 'yarntrailsStoryDrafts';

const MAX_PAGES = 12;
const MAX_TEXT = 2000;
const MAX_TITLE = 120;

const childKey = (babyProfileId) => babyProfileId || 'local';

function readAll(storage) {
  try {
    const raw = storage?.getItem(STORY_DRAFTS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(all, storage) {
  try {
    if (Object.keys(all).length === 0) storage?.removeItem(STORY_DRAFTS_KEY);
    else storage?.setItem(STORY_DRAFTS_KEY, JSON.stringify(all));
  } catch {
    /* storage can be full or blocked */
  }
}

/** A story's title and pages, trimmed to sane sizes, with empty pages dropped. */
export function cleanStory({ title, pages } = {}) {
  const cleanPages = (Array.isArray(pages) ? pages : [])
    .map((page) => ({
      type: typeof page?.type === 'string' ? page.type : 'body',
      text: String(page?.text ?? '').slice(0, MAX_TEXT).trim(),
    }))
    .filter((page) => page.text)
    .slice(0, MAX_PAGES);
  return {
    title: String(title ?? '').slice(0, MAX_TITLE).trim() || 'A story',
    pages: cleanPages,
  };
}

/** This child's drafts, as story-like objects: `{ id, title, pages, story_month, draft: true }`. */
export function readStoryDrafts(babyProfileId, storage = globalThis.localStorage) {
  const mine = readAll(storage)[childKey(babyProfileId)] || {};
  return Object.entries(mine)
    .map(([month, draft]) => {
      const m = clampBookMonth(month);
      if (m == null || !draft || !Array.isArray(draft.pages)) return null;
      return {
        id: `draft-${m}`,
        title: draft.title,
        pages: draft.pages,
        story_month: m,
        language: 'en',
        updatedAt: draft.updatedAt || 0,
        draft: true,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.story_month - b.story_month);
}

export function writeStoryDraft(babyProfileId, month, story, storage = globalThis.localStorage, now = Date.now()) {
  const m = clampBookMonth(month);
  if (m == null) return;
  const all = readAll(storage);
  const key = childKey(babyProfileId);
  all[key] = { ...(all[key] || {}), [m]: { ...cleanStory(story), updatedAt: now } };
  writeAll(all, storage);
}

/** Forget drafts once they are saved to the account: some months, or all of this child's. */
export function clearStoryDrafts(babyProfileId, months = null, storage = globalThis.localStorage) {
  const all = readAll(storage);
  const key = childKey(babyProfileId);
  if (!all[key]) return;
  if (months == null) {
    delete all[key];
  } else {
    for (const m of months) delete all[key][m];
    if (Object.keys(all[key]).length === 0) delete all[key];
  }
  writeAll(all, storage);
}

/**
 * The story to show for a month: the newest one saved to the account, else
 * this browser's edited draft, else the month's default sample.
 *
 * @returns {{ story: object, kind: 'saved' | 'draft' | 'default' }}
 */
export function resolveMonthStory({ month, stories = [], drafts = [], babyName }) {
  const m = clampBookMonth(month);
  const saved = (stories || []).find((story) => clampBookMonth(story?.story_month) === m);
  if (saved) return { story: saved, kind: 'saved' };
  const draft = (drafts || []).find((story) => story.story_month === m);
  if (draft) return { story: draft, kind: 'draft' };
  return { story: defaultMonthStory(m ?? 1, babyName), kind: 'default' };
}
