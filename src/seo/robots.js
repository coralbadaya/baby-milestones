import { SITE_URL } from '../constants/brand.js';
import { ROBOTS_DISALLOW } from './routes.js';
import { buildCanonicalUrl } from './urls.js';

/**
 * Production robots.txt. Allows public pages (including CSS/JS/images).
 * Disallow is not a substitute for noindex on private screens.
 */
/**
 * Crawlers that feed AI assistants and their search (ChatGPT, Perplexity,
 * Claude, Gemini, Copilot). They already follow the rules for `*`; naming them
 * says the public pages are meant to be read and quoted, and a blanket block
 * added later would have to remove these lines on purpose.
 */
export const AI_CRAWLERS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'GPTBot',
  'PerplexityBot',
  'ClaudeBot',
  'Claude-SearchBot',
  'Google-Extended',
  'Applebot-Extended',
];

export function buildRobotsTxt() {
  const rules = ['Allow: /', '', ...ROBOTS_DISALLOW.map((path) => `Disallow: ${path}`)];
  const lines = [
    'User-agent: *',
    ...rules,
    '',
    // A crawler that finds its own name obeys only that group, so the private paths are repeated.
    ...AI_CRAWLERS.map((agent) => `User-agent: ${agent}`),
    ...rules,
    '',
    `Sitemap: ${buildCanonicalUrl('/sitemap.xml')}`,
    '',
  ];
  return lines.join('\n');
}

export { SITE_URL };
