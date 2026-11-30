import { describe, expect, it } from 'vitest';
import { footerMode } from './routes';

describe('footerMode', () => {
  it('uses a one-line footer on phone product screens', () => {
    const compact = [
      '/',
      '/baby',
      '/month/6',
      '/milestones',
      '/mom-care',
      '/essentials',
      '/shopping',
      '/travel',
      '/vaccination',
      '/community/feed',
      '/community/recipes/abc',
      '/progress',
      '/feedback',
      '/tools/milestone-cards',
      '/newsletter/unsubscribe',
      '/story/preview/token',
      '/login',
      '/signup',
      '/verify-email',
      '/account',
    ];
    for (const path of compact) expect(footerMode(path), path).toBe('compact');
  });

  it('keeps the full footer on reading, trust, and unknown pages', () => {
    const full = [
      '/guides',
      '/guides/starting-solids-guide',
      '/faq',
      '/about',
      '/contact',
      '/editorial-policy',
      '/medical-reviewers',
      '/sources',
      '/premium',
      '/privacy',
      '/terms',
      '/cookies',
      '/medical-disclaimer',
      '/accessibility',
      '/not-a-page',
    ];
    for (const path of full) expect(footerMode(path), path).toBe('full');
  });

  it('omits the footer on admin and the baby book', () => {
    expect(footerMode('/admin')).toBe('none');
    expect(footerMode('/admin/insights')).toBe('none');
    expect(footerMode('/baby/book')).toBe('none');
    expect(footerMode('/baby/book/family')).toBe('none');
    expect(footerMode('/book/voice-invite/abc')).toBe('none');
  });
});
