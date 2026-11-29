import { describe, expect, it } from 'vitest';
import { buildSharePayload, withShareUtm } from './shareLinks';

const POST = 'https://yarntrails.com/community/feed/first-real-smile';

describe('withShareUtm', () => {
  it('tags a link with the channel, the share medium and what was shared', () => {
    expect(withShareUtm(POST, 'whatsapp', 'community_feed'))
      .toBe(`${POST}?utm_source=whatsapp&utm_medium=share&utm_campaign=community_feed`);
  });

  it('names the share sheet and copied links plainly', () => {
    expect(withShareUtm(POST, 'native')).toContain('utm_source=share_sheet');
    expect(withShareUtm(POST, 'copy')).toContain('utm_source=copy_link');
    expect(withShareUtm(POST, 'copy')).toContain('utm_campaign=share');
  });

  it('keeps existing query and hash, and replaces older UTM tags', () => {
    const tagged = withShareUtm('https://yarntrails.com/travel?type=flight&utm_source=newsletter#tips', 'x', 'month');
    const url = new URL(tagged);
    expect(url.searchParams.get('type')).toBe('flight');
    expect(url.searchParams.getAll('utm_source')).toEqual(['x']);
    expect(url.hash).toBe('#tips');
  });

  it('leaves non-web links and empty values alone', () => {
    expect(withShareUtm('mailto:hello@yarntrails.com', 'copy')).toBe('mailto:hello@yarntrails.com');
    expect(withShareUtm('', 'copy')).toBe('');
  });
});

describe('buildSharePayload', () => {
  const payload = buildSharePayload({ title: 'First Real Smile', text: 'She smiled.', url: POST, campaign: 'community_feed' });

  it('gives each channel its own tagged link', () => {
    expect(decodeURIComponent(payload.whatsapp)).toContain(`She smiled. ${POST}?utm_source=whatsapp&utm_medium=share&utm_campaign=community_feed`);
    expect(decodeURIComponent(payload.twitter)).toContain('utm_source=x');
    expect(decodeURIComponent(payload.facebook)).toContain('utm_source=facebook');
    expect(payload.url).toContain('utm_source=share_sheet');
    expect(payload.copyUrl).toContain('utm_source=copy_link');
  });

  it('still opens the real share pages', () => {
    expect(payload.whatsapp.startsWith('https://wa.me/?text=')).toBe(true);
    expect(payload.twitter.startsWith('https://twitter.com/intent/tweet?text=')).toBe(true);
    expect(payload.facebook.startsWith('https://www.facebook.com/sharer/sharer.php?u=')).toBe(true);
  });
});
