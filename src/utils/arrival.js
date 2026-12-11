import { LULLABOOK_URL } from './lullabookHandoff.js';

/**
 * How this visitor arrived, for the "where did this user come from" flag.
 *
 * Yarn Trails and Lullabook share one account. Each site records, once, the
 * way a person first arrived (`profiles.came_via` here). A visit that starts
 * from Lullabook is remembered for the rest of the browser tab, because the
 * sign-up or sign-in that follows is usually a few pages later.
 *
 * Arriving from Lullabook means any of:
 *   - the address carries `?from=lullabook` (Lullabook's links to this site),
 *   - the sign-in page was opened with `?next=` pointing back to Lullabook,
 *   - the previous page was on Lullabook.
 */

const KEY = 'yt-arrived-from';

const hostOf = (url) => {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
};

/** True when this page view shows the visitor came from Lullabook. */
export function looksLikeLullabook({ search = '', referrer = '', lullabookUrl = LULLABOOK_URL } = {}) {
  const params = new URLSearchParams(search);
  if (params.get('from') === 'lullabook') return true;
  const lullabookHost = hostOf(lullabookUrl);
  if (!lullabookHost) return false;
  const next = params.get('next');
  if (next && hostOf(next) === lullabookHost) return true;
  return hostOf(referrer) === lullabookHost;
}

function tabStorage() {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/** Call once when the app starts. */
export function noteArrival({ search, referrer, storage = tabStorage() } = {}) {
  if (typeof window === 'undefined' && search === undefined) return;
  const seen = looksLikeLullabook({
    search: search ?? window.location.search,
    referrer: referrer ?? document.referrer,
  });
  if (!seen) return;
  try {
    storage?.setItem(KEY, 'lullabook');
  } catch {
    /* storage blocked: the flag falls back to "direct" */
  }
}

export function arrivedFromLullabook(storage = tabStorage()) {
  try {
    return storage?.getItem(KEY) === 'lullabook';
  } catch {
    return false;
  }
}

/** `signup_via` for a new account made here. */
export const signupVia = (storage) => (arrivedFromLullabook(storage) ? 'lullabook_link' : 'signup');

/** `p_via` for an account made at Lullabook that is opening Yarn Trails for the first time. */
export const joinVia = (storage) => (arrivedFromLullabook(storage) ? 'lullabook_link' : 'direct');

/** This site's name in the shared account's sign-up data (`signup_app`). */
export const THIS_APP = 'yarntrails';
