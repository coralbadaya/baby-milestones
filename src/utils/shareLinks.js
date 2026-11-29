import { SHARE_SUFFIX } from '../constants/brand';

/** `utm_medium` on every link that leaves through a share button. */
export const SHARE_UTM_MEDIUM = 'share';

/** Share channel → `utm_source`. */
export const SHARE_UTM_SOURCES = {
  native: 'share_sheet',
  whatsapp: 'whatsapp',
  x: 'x',
  facebook: 'facebook',
  copy: 'copy_link',
};

/**
 * Tag a shared link so a visit that comes back through it shows up in
 * Insights under UTM / referrer: where it was shared and what was shared.
 * Any UTM tags already on the link are replaced, so a re-share is counted
 * against the newest channel.
 *
 * @param {string} url
 * @param {keyof typeof SHARE_UTM_SOURCES} channel
 * @param {string} [campaign] what was shared, e.g. `community_feed`, `month`
 */
export function withShareUtm(url, channel, campaign = 'share') {
  if (!url) return url;
  let parsed;
  try {
    parsed = new URL(url, typeof window !== 'undefined' ? window.location.origin : 'https://yarntrails.com');
  } catch {
    return url;
  }
  if (!/^https?:$/.test(parsed.protocol)) return url;
  parsed.searchParams.set('utm_source', SHARE_UTM_SOURCES[channel] || String(channel));
  parsed.searchParams.set('utm_medium', SHARE_UTM_MEDIUM);
  parsed.searchParams.set('utm_campaign', campaign);
  return parsed.toString();
}

/**
 * @param {{ title: string, text?: string, url?: string, campaign?: string }} input
 */
export function buildSharePayload({ title, text, url, campaign }) {
  const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '');
  const shareText = text || `${title} ${SHARE_SUFFIX}`;
  const link = (channel) => withShareUtm(shareUrl, channel, campaign);

  return {
    title,
    text: shareText,
    /** Link for the device's own share sheet. */
    url: link('native'),
    copyUrl: link('copy'),
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${link('whatsapp')}`.trim())}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(link('x'))}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link('facebook'))}`,
  };
}

export async function copyShareText(payload) {
  const { text, copyUrl } = buildSharePayload(payload);
  await navigator.clipboard.writeText(`${text}\n${copyUrl}`);
}
