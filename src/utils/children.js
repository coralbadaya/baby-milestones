/**
 * Children on one account. A parent may keep several, and a grandparent, aunt
 * or friend may keep a child who is not theirs, often to make a book as a gift.
 * Rows live in `baby_profiles`; the child being worked on is remembered per
 * browser under ACTIVE_CHILD_KEY.
 */
import { describeAge, parseIsoDate, todayParts } from './birthDate';

export const ACTIVE_CHILD_KEY = 'yarntrailsActiveChildId';
export const MAX_CHILDREN = 12;
export const CHILD_NAME_MAX = 60;

/** Id used for the one child a signed-out visitor keeps in this browser. */
export const LOCAL_CHILD_ID = 'local';

/**
 * Who the child is to the person using the account.
 * `forLabel` finishes "This book is for…"; `short` is the small tag on a child row.
 */
export const CHILD_RELATIONS = [
  { id: 'mine', label: 'My child', short: 'Your child', icon: 'baby' },
  { id: 'grandchild', label: 'My grandchild', short: 'Grandchild', icon: 'heart' },
  { id: 'niece_nephew', label: 'Niece or nephew', short: 'Niece or nephew', icon: 'users' },
  { id: 'friend', label: "A friend's baby", short: "Friend's baby", icon: 'gift' },
  { id: 'other', label: 'Someone else', short: 'Gift', icon: 'sparkles' },
];

/** The colour that marks a child everywhere they appear. Category hues from the Daybreak palette. */
export const CHILD_ACCENTS = ['peach', 'mint', 'lavender', 'rose', 'baby-blue', 'gold'];

const RELATION_IDS = new Set(CHILD_RELATIONS.map((r) => r.id));
const ACCENT_SET = new Set(CHILD_ACCENTS);

export function relationInfo(id) {
  return CHILD_RELATIONS.find((r) => r.id === id) || CHILD_RELATIONS[0];
}

/** True when the child is someone else's: the book is likely a gift. */
export function isGiftRelation(id) {
  return Boolean(id) && id !== 'mine';
}

export function normalizeRelation(id) {
  return RELATION_IDS.has(id) ? id : 'mine';
}

export function normalizeAccent(id) {
  return ACCENT_SET.has(id) ? id : 'peach';
}

/** A row from `baby_profiles` → the child shape the app uses. */
export function rowToChild(row) {
  if (!row) return null;
  const name = (row.name || '').trim();
  return {
    id: row.id,
    name: name && name !== 'Baby' ? name : '',
    birthDate: row.birth_date || '',
    relation: normalizeRelation(row.relation),
    accent: normalizeAccent(row.accent),
    isPrimary: Boolean(row.is_primary),
    createdAt: row.created_at || null,
  };
}

/** Primary first, then in the order they were added. */
export function sortChildren(children) {
  return [...children].sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
  });
}

/** The remembered child when it is still on the account, else the primary one. */
export function pickActiveChild(children, storedId) {
  if (!children.length) return null;
  return children.find((c) => c.id === storedId)
    || children.find((c) => c.isPrimary)
    || children[0];
}

/** What to call a child in copy. Children without a name get a numbered fallback. */
export function childDisplayName(child, index = 0) {
  if (child?.name) return child.name;
  return index > 0 ? `Child ${index + 1}` : 'Your baby';
}

/** One or two letters for the avatar disc. */
export function childInitials(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  if (words.length === 1) return words[0].slice(0, 1).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

/** "5 mo", "3 wk", "2 yr", "Newborn", or "" with no birthday. */
export function childAgeShort(birthDate, today = todayParts()) {
  const birth = parseIsoDate(birthDate);
  if (!birth) return '';
  const age = describeAge(birth, today);
  if (!age) return '';
  if (age.months === 0) {
    if (age.days < 7) return 'Newborn';
    return `${Math.floor(age.days / 7)} wk`;
  }
  if (age.months < 24) return `${age.months} mo`;
  return `${Math.floor(age.months / 12)} yr`;
}

/** Trim and check a name a person typed. Returns an error message, or null when fine. */
export function validateChildName(name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) return 'Add a name or nickname.';
  if (trimmed.length > CHILD_NAME_MAX) return `Keep it under ${CHILD_NAME_MAX} letters.`;
  return null;
}

/** The colour the next child gets: the first one nobody on the account has yet. */
export function nextAccent(children) {
  const used = new Set(children.map((c) => c.accent));
  return CHILD_ACCENTS.find((a) => !used.has(a)) || CHILD_ACCENTS[children.length % CHILD_ACCENTS.length];
}

/** A child form → the columns to write. */
export function childToRow({ name, birthDate, relation, accent }) {
  return {
    name: String(name || '').trim().slice(0, CHILD_NAME_MAX) || 'Baby',
    birth_date: birthDate || null,
    relation: normalizeRelation(relation),
    accent: normalizeAccent(accent),
  };
}

/** True when the database has not had the many-children migration yet. */
export function isMissingColumnError(error) {
  if (!error) return false;
  return error.code === '42703'
    || error.code === 'PGRST204'
    || /column .* does not exist|could not find the '.*' column/i.test(error.message || '');
}

/** A friendly line for an error from adding or removing a child. */
export function childErrorMessage(error) {
  const hint = error?.hint || '';
  const message = error?.message || '';
  if (hint === 'child_limit' || /up to 12 children/i.test(message)) {
    return `One account can keep up to ${MAX_CHILDREN} children.`;
  }
  if (hint === 'last_child' || /at least one child/i.test(message)) {
    return 'An account keeps at least one child. Edit this one instead.';
  }
  return 'That did not save. Check your connection and try again.';
}

export function loadActiveChildId() {
  try {
    return localStorage.getItem(ACTIVE_CHILD_KEY) || '';
  } catch {
    return '';
  }
}

export function saveActiveChildId(id) {
  try {
    if (id && id !== LOCAL_CHILD_ID) localStorage.setItem(ACTIVE_CHILD_KEY, id);
    else localStorage.removeItem(ACTIVE_CHILD_KEY);
  } catch {
    /* private mode */
  }
}
