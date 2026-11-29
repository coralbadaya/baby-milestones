/**
 * Small pure helpers for the community feed: paging, own-like state and the
 * words shown when a pointer rests on a like, comment or share control.
 */

export const FEED_PAGE_SIZE = 5;

export const REACTION_KINDS = ['heart', 'celebrate', 'support'];

const REACTION_WORDS = {
  heart: { one: 'person loved this', many: 'people loved this', verb: 'Send love', undo: 'Take back your love' },
  celebrate: { one: 'person celebrated this', many: 'people celebrated this', verb: 'Celebrate', undo: 'Take back your cheer' },
  support: { one: 'person sent support', many: 'people sent support', verb: 'Send support', undo: 'Take back your support' },
};

/** @param {number} total @param {number} [pageSize] */
export function pageCount(total, pageSize = FEED_PAGE_SIZE) {
  return Math.max(1, Math.ceil(total / pageSize));
}

/** Keep a page number inside what exists. */
export function clampPage(page, total, pageSize = FEED_PAGE_SIZE) {
  return Math.min(Math.max(1, Math.round(page) || 1), pageCount(total, pageSize));
}

/** @template T @param {T[]} items @returns {T[]} */
export function pageItems(items, page, pageSize = FEED_PAGE_SIZE) {
  const current = clampPage(page, items.length, pageSize);
  return items.slice((current - 1) * pageSize, current * pageSize);
}

/** The page an item sits on, or null when it is not in the list. */
export function pageOfItem(items, isItem, pageSize = FEED_PAGE_SIZE) {
  const index = items.findIndex(isItem);
  return index === -1 ? null : Math.floor(index / pageSize) + 1;
}

/**
 * Page numbers to show, with `null` standing for a gap: 1 … 4 5 6 … 12.
 * @returns {(number | null)[]}
 */
export function pageWindow(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((page, i) => {
    if (i > 0 && page - sorted[i - 1] > 1) out.push(null);
    out.push(page);
  });
  return out;
}

/** "Showing 6–10 of 23 posts" */
export function pageRangeLabel(page, total, pageSize = FEED_PAGE_SIZE) {
  if (total === 0) return 'No posts';
  const current = clampPage(page, total, pageSize);
  const first = (current - 1) * pageSize + 1;
  const last = Math.min(total, current * pageSize);
  return `Showing ${first}${last > first ? `–${last}` : ''} of ${total} ${total === 1 ? 'post' : 'posts'}`;
}

/**
 * What a like control says on hover: how many, and whether you are one of them.
 * @param {'heart' | 'celebrate' | 'support'} kind
 */
export function reactionInfo(kind, count, mine) {
  const words = REACTION_WORDS[kind];
  const total = Math.max(0, Number(count) || 0);
  if (total === 0) return `${words.verb} — be the first`;
  if (mine && total === 1) return `You ${words.one.replace('person ', '')} · tap to undo`;
  if (mine) return `You and ${total - 1} ${total - 1 === 1 ? 'other' : 'others'} · tap to undo`;
  return `${total} ${total === 1 ? words.one : words.many}`;
}

/** Screen-reader name for a like control. */
export function reactionActionLabel(kind, mine) {
  return mine ? REACTION_WORDS[kind].undo : REACTION_WORDS[kind].verb;
}

export function commentInfo(count) {
  const total = Math.max(0, Number(count) || 0);
  if (total === 0) return 'No comments yet — start the conversation';
  return `${total} ${total === 1 ? 'comment' : 'comments'} · tap to read`;
}

export function shareInfo(count) {
  const total = Math.max(0, Number(count) || 0);
  if (total === 0) return 'Not shared yet';
  return `Shared ${total} ${total === 1 ? 'time' : 'times'}`;
}

/** True when the database does not have a function yet (migration not applied). */
export function isMissingFunctionError(error) {
  if (!error) return false;
  return error.code === 'PGRST202' || /could not find the function/i.test(error.message || '');
}
