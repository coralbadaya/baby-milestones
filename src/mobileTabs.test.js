import { describe, expect, it } from 'vitest';
import { MOBILE_TABS, MORE_MENU, ROUTES, mobileTabFromPath } from './routes';

describe('phone tab bar (plan P1-2)', () => {
  it('is Today, Album, Community, Baby, More', () => {
    expect(MOBILE_TABS.map((t) => t.key)).toEqual(['today', 'book', 'community', 'baby', 'more']);
  });

  it('lights exactly one tab per route', () => {
    const cases = {
      '/': 'today',
      '/baby': 'baby',
      '/month/6': 'baby',
      '/milestones': 'baby',
      '/vaccination': 'baby',
      '/baby/book': 'book',
      '/baby/book/family': 'book',
      '/book/voice-invite/abc': 'book',
      '/mom-care': 'more',
      '/essentials': 'baby',
      '/shopping': 'baby',
      '/travel': 'baby',
      '/guides/6-month-old-milestones': 'more',
      '/community/feed': 'community',
      '/community/feed/first-smile-abc': 'community',
      '/account': 'more',
    };
    for (const [path, tab] of Object.entries(cases)) expect(mobileTabFromPath(path), path).toBe(tab);
  });

  it('puts every page that is not a tab in More', () => {
    const inMore = MORE_MENU.flatMap((g) => g.links.map((l) => l.to));
    for (const to of [ROUTES.momCare, ROUTES.shopping, ROUTES.travel, ROUTES.progress, ROUTES.guides, ROUTES.faq, ROUTES.milestones]) {
      expect(inMore).toContain(to);
    }
    expect(inMore).toContain(ROUTES.essentials);
    expect(inMore).toContain(ROUTES.vaccination);
    expect(inMore).not.toContain(ROUTES.communityTab('feed'));
  });
});
