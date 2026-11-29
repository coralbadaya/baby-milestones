import { trackEvent } from './analytics';

/**
 * Community engagement events. `tab` is `feed`, `recipes` or `tips`;
 * `item` is the post slug or recipe/tip id, never anything about the person.
 */

/** @param {'native' | 'whatsapp' | 'x' | 'facebook' | 'copy'} channel */
export function trackCommunityShare(tab, item, channel) {
  trackEvent('content_shared', { feature: channel, tab, item: String(item) });
}

/** @param {string} kind `heart` | `celebrate` | `support` on the feed, `helpful` on tips, `save` on recipes */
export function trackCommunityReaction(tab, item, kind) {
  trackEvent('community_reaction', { feature: kind, tab, item: String(item) });
}

export function trackCommunityComment(tab, item) {
  trackEvent('community_comment', { tab, item: String(item) });
}
