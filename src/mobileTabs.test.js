import { describe, expect, it } from 'vitest';
import { MOBILE_TABS, MORE_MENU, ROUTES, mobileTabFromPath } from './routes';

describe('phone tab bar (plan P1-2)', () => {
  it('is Today, Baby, Essentials, Book, More', () => {
    expect(MOBILE_TABS.map((t) => t.key)).toEqual(['today', 'baby', 'essentials', 'book', 'more']);
  });

  it('lights exactly one tab per route', () => {
    const cases = {
      '/': 'today',
      '/baby': 'baby',
      '/month/6': 'baby',
      '/milestones': 'baby',
      '/vaccination': 'essentials',
      '/baby/book': 'book',
      '/baby/book/family': 'book',
      '/book/voice-invite/abc': 'book',
      '/mom-care': 'more',
      '/essentials': 'essentials',
      '/shopping': 'essentials',
      '/travel': 'essentials',
      '/guides/6-month-old-milestones': 'more',
      '/community/feed': 'more',
      '/account': 'more',
    };
    for (const [path, tab] of Object.entries(cases)) expect(mobileTabFromPath(path), path).toBe(tab);
  });

  it('puts every page that is not a tab in More', () => {
    const inMore = MORE_MENU.flatMap((g) => g.links.map((l) => l.to));
    for (const to of [ROUTES.momCare, ROUTES.travel, ROUTES.progress, ROUTES.guides, ROUTES.faq, ROUTES.milestones]) {
      expect(inMore).toContain(to);
    }
    expect(inMore).not.toContain(ROUTES.essentials);
    expect(inMore).not.toContain(ROUTES.vaccination);
  });
});
