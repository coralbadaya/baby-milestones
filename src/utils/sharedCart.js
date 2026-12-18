import { useEffect, useState } from 'react';

/**
 * How many things are in the Yarn Trails cart, for the badge on the header's Cart.
 *
 * The cart itself belongs to book.yarntrails.com and gifts.yarntrails.com: their
 * Worker keeps it (/api/cart) and finds it from the `yt_cart` cookie, which is set
 * for all of .yarntrails.com, or from the account when signed in. vercel.json sends
 * yarntrails.com/api/cart to the same Worker, so this site reads the same cart
 * without any cross-site request. It only reads: changes happen on the gift shop.
 */

const CACHE_KEY = 'yt:cart-count';

function readCached() {
  try {
    const n = Number(localStorage.getItem(CACHE_KEY));
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function writeCached(n) {
  try {
    localStorage.setItem(CACHE_KEY, String(n));
  } catch {
    /* private mode: the badge shows after the first answer */
  }
}

/** Reads the count from the Worker's answer; null when it is not a cart. */
export function countFromAnswer(body) {
  const n = Number(body?.count);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

async function accessToken() {
  try {
    const { supabase } = await import('./supabaseClient.js');
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  } catch {
    return null;
  }
}

export async function fetchCartCount(fetchImpl = fetch) {
  const headers = {};
  const token = await accessToken();
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetchImpl('/api/cart', { headers, credentials: 'same-origin' });
  if (!res.ok) return null;
  const type = res.headers.get('content-type') || '';
  if (!type.includes('json')) return null;
  return countFromAnswer(await res.json());
}

const listeners = new Set();
let current = null;
let inFlight = null;

function publish(n) {
  current = n;
  writeCached(n);
  listeners.forEach((fn) => fn(n));
}

function refresh() {
  if (inFlight) return inFlight;
  inFlight = fetchCartCount()
    .then((n) => {
      if (n !== null) publish(n);
    })
    .catch(() => {})
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

/**
 * The cart count, shown at once from the last answer and then kept fresh: on
 * load, on signing in or out, and whenever the page comes back into view (the
 * gift shop may have changed it in another tab).
 */
export function useSharedCartCount(signedInKey = '') {
  const [count, setCount] = useState(() => current ?? readCached());

  useEffect(() => {
    listeners.add(setCount);
    return () => listeners.delete(setCount);
  }, []);

  useEffect(() => {
    void refresh();
  }, [signedInKey]);

  useEffect(() => {
    const again = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', again);
    window.addEventListener('focus', again);
    return () => {
      document.removeEventListener('visibilitychange', again);
      window.removeEventListener('focus', again);
    };
  }, []);

  return count;
}
