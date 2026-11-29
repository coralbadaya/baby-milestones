/**
 * An anonymous id for this browser, so a like or share from someone who is
 * not signed in can be stored once and recognised next time. It is a random
 * value, not tied to a person, and is only made when the visitor first acts.
 */

const STORAGE_KEY = 'yarntrailsVisitorId';

function randomId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/** The id if this browser already has one; never creates it. */
export function peekVisitorId() {
  try {
    return localStorage.getItem(STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

/** The id for this browser, created on first use. Null when storage is unavailable. */
export function getVisitorId() {
  try {
    let id = localStorage.getItem(STORAGE_KEY);
    if (!id) {
      id = randomId();
      localStorage.setItem(STORAGE_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}
