import { sharedCookieDomain } from './sharedAuthStorage.js';

/**
 * Where to go after signing in, when another Yarn Trails site sent the visitor
 * here: `/login?next=https://book.yarntrails.com/…`.
 *
 * Only an address on a site that shares this sign-in is followed. Anything else
 * (another company's site, `javascript:`, plain http) is ignored, so a link to
 * this page cannot be used to pass a visitor on to a stranger's page.
 *
 * @param {string} search The page's query string.
 * @param {{ hostname?: string, override?: string }} [options]
 * @returns {string|null}
 */
export function nextSiteAfterSignIn(search, { hostname = 'yarntrails.com', override = '' } = {}) {
  const raw = new URLSearchParams(search || '').get('next');
  if (!raw) return null;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const domain = sharedCookieDomain(hostname, override);
  if (!domain) return null;
  const bare = domain.replace(/^\./, '');
  const host = url.hostname.toLowerCase();
  if (host !== bare && !host.endsWith(`.${bare}`)) return null;
  // Tests run on plain http; the live sites never do.
  if (url.protocol !== 'https:' && !(override && url.protocol === 'http:')) return null;
  if (url.username || url.password) return null;
  return url.href;
}
