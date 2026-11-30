import { escapeHtml } from './prerenderHtml.js';

function items(list, render) {
  return (list || []).map(render).join('');
}

/**
 * Visible month HTML for crawlers. Includes milestones, watch-for, activities, and links.
 * @param {object} data
 */
export function monthPrerenderHtml(data) {
  if (!data) return '';
  const month = data.month;
  const prev = month > 1 ? `<a href="/month/${month - 1}">Month ${month - 1}</a>` : '';
  const next = month < 36 ? `<a href="/month/${month + 1}">Month ${month + 1}</a>` : '';
  const physical = items(data.physical, (item) => (
    `<li>${escapeHtml(item.text)}${item.tip ? ` ${escapeHtml(item.tip)}` : ''}</li>`
  ));
  const emotional = items(data.emotional, (item) => (
    `<li>${escapeHtml(item.text)}${item.tip ? ` ${escapeHtml(item.tip)}` : ''}</li>`
  ));
  const activities = items(data.activities, (item) => (
    `<li><strong>${escapeHtml(item.name)}.</strong> ${escapeHtml(item.description || '')}</li>`
  ));
  const watch = items(data.watchFor, (text) => `<li>${escapeHtml(text)}</li>`);
  const weeks = items(data.weeklyTips, (tip) => `<li>Week ${tip.week}: ${escapeHtml(tip.tip)}</li>`);
  const notes = items([...(data.pros || []), ...(data.cons || [])], (text) => `<li>${escapeHtml(text)}</li>`);

  return `<article>
    <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/baby">My Baby</a> / Month ${month}</nav>
    <h1>Month ${month}: ${escapeHtml(data.title)}</h1>
    <p>${escapeHtml(data.summary || '')} These notes are a range, not a race. Your pediatrician knows your baby.</p>
    <p>${[prev, next].filter(Boolean).join(' · ')} · <a href="/vaccination">Vaccination</a> · <a href="/mom-care">My Care</a> · <a href="/sources">Sources</a> · <a href="/guides">Guides</a></p>
    <h2>Moving and body</h2><ul>${physical}</ul>
    <h2>Feelings, people, and thinking</h2><ul>${emotional}</ul>
    <h2>Play ideas</h2><ul>${activities}</ul>
    <h2>Watch for</h2><p>Mention these to your pediatrician if they persist. They are not a diagnosis.</p><ul>${watch}</ul>
    <h2>This month in the family</h2><ul>${notes}</ul>
    <h2>Week by week</h2><ul>${weeks}</ul>
  </article>`;
}

/** @param {string} html */
export function visibleWordCount(html) {
  return String(html || '')
    .replace(/<[^>]*>/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .length;
}
