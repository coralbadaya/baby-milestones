import { describe, expect, it } from 'vitest';
import { PLUS_PROMO_OPEN } from '../constants/premium';
import { HOME_JOBS, HOMEPAGE_COPY, homepageBodyHtml } from './homepageCopy';
import { ROUTES } from '../routes';

describe('homepage copy', () => {
  it('keeps the open promo off the home tiles', () => {
    if (!PLUS_PROMO_OPEN) return;
    expect(HOME_JOBS.find((job) => job.label === 'Album')?.detail).not.toMatch(/promo/i);
    expect(HOME_JOBS.find((job) => job.label === 'Album')?.detail).toMatch(/flipbook/i);
  });

  it('does not sell Plus on Today', () => {
    expect(HOME_JOBS.some((job) => job.to === ROUTES.premium)).toBe(false);
    expect(HOMEPAGE_COPY.links.some((link) => link.to === ROUTES.premium)).toBe(false);
    const words = homepageBodyHtml().replace(/<[^>]+>/g, ' ');
    expect(words).not.toMatch(/\bplus\b|premium/i);
  });

  it('has five tiles, which the layout in today.css is drawn for', () => {
    expect(HOME_JOBS).toHaveLength(5);
  });
});
