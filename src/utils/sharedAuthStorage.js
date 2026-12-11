/**
 * Where the sign-in is kept, so that one sign-in covers every Yarn Trails site.
 *
 * Supabase keeps a session in localStorage, which only yarntrails.com itself
 * can read. Lullabook (book.yarntrails.com) could not see it and asked parents
 * to sign in again. Here the session goes in a cookie for `.yarntrails.com`,
 * which every site under that name reads and renews.
 *
 * The cookie is written the way @supabase/ssr writes one (`base64-` followed
 * by base64url JSON, split into `.0`, `.1`, … when long), so either site can
 * move to that library later without signing anyone out.
 *
 * Off yarntrails.com (localhost, Vercel previews) and where cookies are
 * blocked, there is no shared storage and Supabase uses localStorage as before.
 *
 * Lullabook has the same code in src/lib/sharedAuthCookie.ts. Keep the two alike.
 */

const SHARED_HOST = 'yarntrails.com';
/** Browsers keep at most about 4096 bytes per cookie, name and settings included. */
const CHUNK_SIZE = 3180;
/** The longest a browser will keep a cookie (400 days). Renewed on every write. */
const MAX_AGE_SECONDS = 400 * 24 * 60 * 60;
const BASE64_PREFIX = 'base64-';
/** Set once the session has been moved out of localStorage, or written here. */
const MOVED_FLAG = 'yt-auth-shared';

/** The cookie domain for a page on `hostname`, or null when the sign-in stays on that host. */
export function sharedCookieDomain(hostname, override = '') {
  if (override) return override;
  const host = String(hostname || '').toLowerCase();
  return host === SHARED_HOST || host.endsWith(`.${SHARED_HOST}`) ? `.${SHARED_HOST}` : null;
}

/** The name Supabase gives the saved session of the project at `supabaseUrl`. */
export function authStorageKey(supabaseUrl) {
  try {
    return `sb-${new URL(supabaseUrl).hostname.split('.')[0]}-auth-token`;
  } catch {
    return '';
  }
}

const toBase64Url = (text) => {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (text) => {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=');
  const binary = atob(padded);
  return new TextDecoder().decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
};

export const encodeCookieValue = (value) => BASE64_PREFIX + toBase64Url(value);

export function decodeCookieValue(raw) {
  try {
    if (raw.startsWith(BASE64_PREFIX)) return fromBase64Url(raw.slice(BASE64_PREFIX.length));
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

/** Every cookie on the page, by name. */
export function parseCookies(cookieString) {
  const jar = new Map();
  for (const part of String(cookieString || '').split(';')) {
    const at = part.indexOf('=');
    if (at < 0) continue;
    const name = part.slice(0, at).trim();
    if (name && !jar.has(name)) jar.set(name, part.slice(at + 1).trim());
  }
  return jar;
}

/** The saved value under `key`, whole or put back together from its pieces. */
export function readChunked(jar, key) {
  if (jar.has(key)) return decodeCookieValue(jar.get(key));
  let joined = '';
  for (let i = 0; jar.has(`${key}.${i}`); i += 1) joined += jar.get(`${key}.${i}`);
  return joined ? decodeCookieValue(joined) : null;
}

/** The cookies to write for `value`: one, or numbered pieces when it is long. */
export function toChunks(key, value) {
  const encoded = encodeCookieValue(value);
  if (encoded.length <= CHUNK_SIZE) return [{ name: key, value: encoded }];
  const chunks = [];
  for (let i = 0; i * CHUNK_SIZE < encoded.length; i += 1) {
    chunks.push({ name: `${key}.${i}`, value: encoded.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE) });
  }
  return chunks;
}

/** Names of the cookies that hold `key` now (the whole value and any pieces). */
const namesFor = (jar, key) => [...jar.keys()].filter((name) => name === key || (name.startsWith(`${key}.`) && /^\d+$/.test(name.slice(key.length + 1))));

/**
 * A place for Supabase to keep its session (`auth.storage`).
 *
 * @param {{ domain: string, doc?: Document, local?: Storage|null, secure?: boolean }} options
 */
export function createSharedAuthStorage({ domain, doc = document, local = null, secure = true }) {
  const settings = `; Domain=${domain}; Path=/; SameSite=Lax${secure ? '; Secure' : ''}`;
  const jar = () => parseCookies(doc.cookie);
  const put = (name, value) => {
    doc.cookie = `${name}=${value}${settings}; Max-Age=${MAX_AGE_SECONDS}`;
  };
  const drop = (name) => {
    doc.cookie = `${name}=${settings}; Max-Age=0`;
  };
  const localGet = (key) => {
    try {
      return local?.getItem(key) ?? null;
    } catch {
      return null;
    }
  };
  const localSet = (key, value) => {
    try {
      local?.setItem(key, value);
    } catch {
      /* storage blocked or full: the cookie is the copy that counts */
    }
  };
  const localRemove = (key) => {
    try {
      local?.removeItem(key);
    } catch {
      /* storage blocked */
    }
  };

  const write = (key, value) => {
    const chunks = toChunks(key, value);
    const keep = new Set(chunks.map((c) => c.name));
    for (const name of namesFor(jar(), key)) if (!keep.has(name)) drop(name);
    for (const chunk of chunks) put(chunk.name, chunk.value);
  };

  return {
    getItem(key) {
      const shared = readChunked(jar(), key);
      if (shared !== null) return shared;
      // A sign-in from before the cookie existed moves across once. After that
      // a missing cookie means signed out, wherever that happened.
      if (localGet(MOVED_FLAG)) return null;
      const earlier = localGet(key);
      if (earlier === null) return null;
      write(key, earlier);
      localSet(MOVED_FLAG, '1');
      return earlier;
    },
    setItem(key, value) {
      write(key, value);
      // A copy stays in localStorage: Home reads it to tell a member from a
      // guest before the first paint (hasStoredSession).
      localSet(key, value);
      localSet(MOVED_FLAG, '1');
    },
    removeItem(key) {
      for (const name of namesFor(jar(), key)) drop(name);
      localRemove(key);
    },
  };
}

/** True when this page can keep a cookie for `domain` and read it back. */
export function cookiesWork({ domain, doc = document, secure = true }) {
  const name = 'yt-cookie-check';
  const settings = `; Domain=${domain}; Path=/; SameSite=Lax${secure ? '; Secure' : ''}`;
  try {
    doc.cookie = `${name}=1${settings}; Max-Age=60`;
    const ok = parseCookies(doc.cookie).get(name) === '1';
    doc.cookie = `${name}=${settings}; Max-Age=0`;
    return ok;
  } catch {
    return false;
  }
}

/**
 * The shared storage for this page, or undefined to leave Supabase on localStorage.
 *
 * @param {{ override?: string }} [options] `override` names a cookie domain to use off yarntrails.com (tests).
 */
export function sharedAuthStorageForThisPage({ override = '' } = {}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
  const domain = sharedCookieDomain(window.location.hostname, override);
  if (!domain) return undefined;
  const secure = window.location.protocol === 'https:';
  if (!cookiesWork({ domain, secure })) return undefined;
  let local;
  try {
    local = window.localStorage;
  } catch {
    local = null;
  }
  return createSharedAuthStorage({ domain, local, secure });
}
