/**
 * Crawler-visible body for /premium: the same plan comparison the page shows
 * (PLAN_LIMIT_ROWS) and the same India prices, so what is read matches what is seen.
 */
import { ALBUM_NAME, ALBUM_SITE_URL } from '../constants/brand.js';
import { INR_PRICE_ANCHOR, PLANS, PLAN_LIMIT_ROWS, PLUS_PROMO_LINE, PLUS_PROMO_OPEN } from '../constants/premium.js';
import { ROUTES } from '../routes.js';
import { escapeHtml } from './prerenderHtml.js';

const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

/** @param {{ heading: string, lead: string }} page */
export function premiumBodyHtml({ heading, lead }) {
  const rows = PLAN_LIMIT_ROWS.map((row) => `<tr><th scope="row">${escapeHtml(row.label)}</th><td>${escapeHtml(row.basic.value)}</td><td>${escapeHtml(row.plus.value)}</td></tr>`).join('');
  return `<article>
    <h1>${escapeHtml(heading)}</h1>
    <p>${escapeHtml(lead)}</p>
    ${PLUS_PROMO_OPEN ? `<p>${escapeHtml(PLUS_PROMO_LINE)}</p>` : ''}
    <h2>${escapeHtml(PLANS.basic.name)} and ${escapeHtml(PLANS.plus.name)}</h2>
    <table>
      <thead><tr><th scope="col">What you get</th><th scope="col">Basic (free)</th><th scope="col">Plus</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p>${escapeHtml(PLANS.plus.name)} in India: ${rupees(INR_PRICE_ANCHOR.priceMonthly)} a month or ${rupees(INR_PRICE_ANCHOR.priceAnnual)} a year.</p>
    <p><a href="${escapeHtml(ROUTES.babyBook)}">${escapeHtml(ALBUM_NAME)}</a> · <a href="${escapeHtml(`${ALBUM_SITE_URL}/`)}">The book studio</a> · <a href="${escapeHtml(ROUTES.faq)}">Questions</a></p>
  </article>`;
}
