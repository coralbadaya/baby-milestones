/**
 * Writes public/sitemap.xml and public/robots.txt from the live route inventory.
 * Run: npm run generate:sitemap (also runs as part of npm run build).
 *
 * lastmod is only written from a real date: a guide's `updated`, or the last
 * commit of the file a page's content comes from (plan P1-18). Without git
 * history the date is simply left out.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import guides from '../src/data/guides.js';
import milestones from '../src/data/milestones.js';
import { getIndexableEntries } from '../src/seo/routes.js';
import { buildRobotsTxt } from '../src/seo/robots.js';
import { buildSitemapDocuments } from '../src/seo/sitemap.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, '..', 'public');

const root = join(__dirname, '..');
const gitDates = new Map();
function lastCommitDate(file) {
  if (!gitDates.has(file)) {
    let date = null;
    try {
      date = execFileSync('git', ['log', '-1', '--format=%cs', '--', file], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
    } catch { /* no git history (shallow or missing): leave lastmod out */ }
    gitDates.set(file, date);
  }
  return gitDates.get(file);
}

/** Where each page's content lives, for its last-changed date. */
const CONTENT_SOURCE = [
  [/^\/month\/\d+$/, 'src/data/milestones.js'],
  [/^\/milestones$/, 'src/data/milestones.js'],
  [/^\/baby$/, 'src/pages/Baby.jsx'],
  [/^\/progress$/, 'src/pages/Dashboard.jsx'],
  [/^\/vaccination$/, 'src/data/vaccines/index.js'],
  [/^\/mom-care$/, 'src/data/momCareTips.js'],
  [/^\/shopping$/, 'src/data/shoppingAndCare.js'],
  [/^\/travel$/, 'src/data/travelTips.js'],
  [/^\/essentials$/, 'src/pages/Essentials.jsx'],
  [/^\/guides(\/|$)/, 'src/data/guides.js'],
  [/^\/faq$/, 'src/data/legalContent.js'],
  [/^\/(about|editorial-policy|medical-reviewers|privacy|terms|cookies|medical-disclaimer|accessibility)$/, 'src/data/legalContent.js'],
  [/^\/sources$/, 'src/data/sources.js'],
  [/^\/premium$/, 'src/pages/Premium.jsx'],
  [/^\/$/, 'src/data/homepageCopy.js'],
];

// Pages that name another URL as canonical stay out of the sitemap (plan P1-14).
const entries = getIndexableEntries(guides, milestones)
  .filter((entry) => entry.inSitemap !== false)
  .map((entry) => {
    if (entry.lastModified) return entry;
    const source = CONTENT_SOURCE.find(([re]) => re.test(entry.path))?.[1];
    const date = source ? lastCommitDate(source) : null;
    return date ? { ...entry, lastModified: date } : entry;
  });
const { files, urls } = buildSitemapDocuments(entries);

for (const file of files) {
  writeFileSync(join(publicDir, file.filename), file.xml);
  console.log(`Wrote ${file.filename} (${file.xml.length} bytes)`);
}

writeFileSync(join(publicDir, 'robots.txt'), buildRobotsTxt());
console.log(`Wrote robots.txt and ${urls.length} sitemap URLs`);
