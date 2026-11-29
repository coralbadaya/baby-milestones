import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./analytics', () => ({ trackEvent: vi.fn() }));

const { trackEvent } = await import('./analytics');
const { trackCommunityComment, trackCommunityReaction, trackCommunityShare } = await import('./communityTracking');
const { sanitizeAnalyticsProps } = await import('./analyticsEvents');

describe('communityTracking', () => {
  beforeEach(() => trackEvent.mockClear());

  it('records a share with its channel, section and post', () => {
    trackCommunityShare('feed', 'first-real-smile', 'whatsapp');
    expect(trackEvent).toHaveBeenCalledWith('content_shared', { feature: 'whatsapp', tab: 'feed', item: 'first-real-smile' });
  });

  it('records likes, helpful marks and saves as reactions', () => {
    trackCommunityReaction('feed', 'first-real-smile', 'heart');
    trackCommunityReaction('recipes', 42, 'save');
    expect(trackEvent).toHaveBeenNthCalledWith(1, 'community_reaction', { feature: 'heart', tab: 'feed', item: 'first-real-smile' });
    expect(trackEvent).toHaveBeenNthCalledWith(2, 'community_reaction', { feature: 'save', tab: 'recipes', item: '42' });
  });

  it('records a comment without its text or author', () => {
    trackCommunityComment('feed', 'first-real-smile');
    expect(trackEvent).toHaveBeenCalledWith('community_comment', { tab: 'feed', item: 'first-real-smile' });
  });

  it('sends only allow-listed fields to the warehouse', () => {
    expect(sanitizeAnalyticsProps({ feature: 'heart', tab: 'feed', item: 'first-real-smile', text: 'so sweet', author: 'Asha' }))
      .toEqual({ feature: 'heart', tab: 'feed', item: 'first-real-smile' });
  });
});
