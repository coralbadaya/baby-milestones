import { describe, expect, it } from 'vitest';
import {
  authStorageKey,
  createSharedAuthStorage,
  decodeCookieValue,
  encodeCookieValue,
  parseCookies,
  readChunked,
  sharedCookieDomain,
  toChunks,
} from './sharedAuthStorage.js';
import { nextSiteAfterSignIn } from './afterSignIn.js';

/** A stand-in for document.cookie: keeps what a browser would keep. */
function fakeDocument() {
  const jar = new Map();
  const written = [];
  return {
    written,
    jar,
    get cookie() {
      return [...jar].map(([name, value]) => `${name}=${value}`).join('; ');
    },
    set cookie(text) {
      written.push(text);
      const [pair, ...settings] = text.split(';').map((part) => part.trim());
      const at = pair.indexOf('=');
      const name = pair.slice(0, at);
      const value = pair.slice(at + 1);
      const maxAge = settings.find((part) => part.toLowerCase().startsWith('max-age='));
      if (maxAge && Number(maxAge.split('=')[1]) <= 0) jar.delete(name);
      else jar.set(name, value);
    },
  };
}

function fakeLocal(start = {}) {
  const map = new Map(Object.entries(start));
  return {
    map,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
}

const KEY = 'sb-abc-auth-token';
const session = (padding = 0) => JSON.stringify({ access_token: 'a.b.c', refresh_token: 'r1', user: { id: 'u1', email: 'mum@example.com', name: 'Zoë ✨' }, pad: 'x'.repeat(padding) });

describe('sharedCookieDomain', () => {
  it('shares the sign-in across yarntrails.com and nowhere else', () => {
    expect(sharedCookieDomain('yarntrails.com')).toBe('.yarntrails.com');
    expect(sharedCookieDomain('www.yarntrails.com')).toBe('.yarntrails.com');
    expect(sharedCookieDomain('book.yarntrails.com')).toBe('.yarntrails.com');
    expect(sharedCookieDomain('localhost')).toBeNull();
    expect(sharedCookieDomain('baby-milestones-git-x.vercel.app')).toBeNull();
    expect(sharedCookieDomain('notyarntrails.com')).toBeNull();
    expect(sharedCookieDomain('yarntrails.com.evil.example')).toBeNull();
    expect(sharedCookieDomain('app.lvh.me', '.lvh.me')).toBe('.lvh.me');
  });
});

describe('authStorageKey', () => {
  it('is the name Supabase uses for the project', () => {
    expect(authStorageKey('https://cfhwmjidpikwsoivqryf.supabase.co')).toBe('sb-cfhwmjidpikwsoivqryf-auth-token');
    expect(authStorageKey('')).toBe('');
  });
});

describe('cookie values', () => {
  it('come back as they went in, accents and all', () => {
    expect(decodeCookieValue(encodeCookieValue(session()))).toBe(session());
    expect(encodeCookieValue(session())).toMatch(/^base64-[A-Za-z0-9_-]+$/);
  });

  it('reads a plain JSON cookie too', () => {
    expect(decodeCookieValue(encodeURIComponent('{"a":1}'))).toBe('{"a":1}');
  });

  it('splits a long session into pieces and joins them again', () => {
    const long = session(9000);
    const chunks = toChunks(KEY, long);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.map((c) => c.name)).toEqual(chunks.map((_, i) => `${KEY}.${i}`));
    expect(Math.max(...chunks.map((c) => c.value.length))).toBeLessThanOrEqual(3180);
    const jar = parseCookies(chunks.map((c) => `${c.name}=${c.value}`).join('; '));
    expect(readChunked(jar, KEY)).toBe(long);
  });
});

describe('createSharedAuthStorage', () => {
  it('writes a cookie for the whole domain', () => {
    const doc = fakeDocument();
    const storage = createSharedAuthStorage({ domain: '.yarntrails.com', doc, local: fakeLocal() });
    storage.setItem(KEY, session());
    expect(doc.written.at(-1)).toContain('Domain=.yarntrails.com; Path=/; SameSite=Lax; Secure; Max-Age=34560000');
    expect(storage.getItem(KEY)).toBe(session());
  });

  it('moves a sign-in from before the cookie across, once', () => {
    const doc = fakeDocument();
    const local = fakeLocal({ [KEY]: session() });
    const storage = createSharedAuthStorage({ domain: '.yarntrails.com', doc, local });
    expect(storage.getItem(KEY)).toBe(session());
    expect(doc.jar.has(KEY)).toBe(true);
    // The cookie goes (signed out on the other site): the old copy must not bring the sign-in back.
    doc.jar.clear();
    expect(storage.getItem(KEY)).toBeNull();
  });

  it('is signed out when nothing was ever saved', () => {
    const storage = createSharedAuthStorage({ domain: '.yarntrails.com', doc: fakeDocument(), local: fakeLocal() });
    expect(storage.getItem(KEY)).toBeNull();
  });

  it('keeps a copy in localStorage and clears both on sign-out', () => {
    const doc = fakeDocument();
    const local = fakeLocal();
    const storage = createSharedAuthStorage({ domain: '.yarntrails.com', doc, local });
    storage.setItem(KEY, session(9000));
    expect(local.getItem(KEY)).toBe(session(9000));
    storage.removeItem(KEY);
    expect(doc.jar.size).toBe(0);
    expect(local.getItem(KEY)).toBeNull();
    expect(storage.getItem(KEY)).toBeNull();
  });

  it('leaves no stale pieces when a session shrinks or grows', () => {
    const doc = fakeDocument();
    const storage = createSharedAuthStorage({ domain: '.yarntrails.com', doc, local: fakeLocal() });
    storage.setItem(KEY, session(9000));
    storage.setItem(KEY, session());
    expect([...doc.jar.keys()]).toEqual([KEY]);
    expect(storage.getItem(KEY)).toBe(session());
    storage.setItem(KEY, session(9000));
    expect(doc.jar.has(KEY)).toBe(false);
    expect(storage.getItem(KEY)).toBe(session(9000));
  });

  it('does not touch other cookies', () => {
    const doc = fakeDocument();
    doc.cookie = 'theme=dark';
    doc.cookie = `${KEY}-code-verifier=keep`;
    const storage = createSharedAuthStorage({ domain: '.yarntrails.com', doc, local: fakeLocal() });
    storage.setItem(KEY, session());
    storage.removeItem(KEY);
    expect([...doc.jar.keys()]).toEqual(['theme', `${KEY}-code-verifier`]);
  });

  it('works without localStorage', () => {
    const storage = createSharedAuthStorage({ domain: '.yarntrails.com', doc: fakeDocument(), local: null });
    storage.setItem(KEY, session());
    expect(storage.getItem(KEY)).toBe(session());
  });
});

describe('nextSiteAfterSignIn', () => {
  it('goes back to another Yarn Trails site', () => {
    const next = 'https://book.yarntrails.com/#/import?code=1';
    expect(nextSiteAfterSignIn(`?next=${encodeURIComponent(next)}`)).toBe(next);
  });

  it('goes nowhere else', () => {
    const tryNext = (next, options) => nextSiteAfterSignIn(`?next=${encodeURIComponent(next)}`, options);
    expect(nextSiteAfterSignIn('')).toBeNull();
    expect(tryNext('https://evil.example/')).toBeNull();
    expect(tryNext('https://book.yarntrails.com.evil.example/')).toBeNull();
    expect(tryNext('https://evilyarntrails.com/')).toBeNull();
    expect(tryNext('http://book.yarntrails.com/')).toBeNull();
    expect(tryNext('javascript:alert(1)')).toBeNull();
    expect(tryNext('//evil.example')).toBeNull();
    expect(tryNext('/account')).toBeNull();
    expect(tryNext('https://book.yarntrails.com@evil.example/')).toBeNull();
    expect(tryNext('https://user:pw@book.yarntrails.com/')).toBeNull();
    // On a preview address the sign-in is not shared, so there is nowhere to go back to.
    expect(tryNext('https://book.yarntrails.com/', { hostname: 'x.vercel.app' })).toBeNull();
  });

  it('follows the test domain only when one is set', () => {
    const next = 'http://book.lvh.me:5180/#/';
    expect(nextSiteAfterSignIn(`?next=${encodeURIComponent(next)}`, { hostname: 'app.lvh.me', override: '.lvh.me' })).toBe(next);
    expect(nextSiteAfterSignIn(`?next=${encodeURIComponent(next)}`, { hostname: 'app.lvh.me' })).toBeNull();
  });
});
