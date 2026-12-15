/**
 * Writes public/sitemap.xml, public/robots.txt and public/llms.txt from the live route inventory.
 * Run: npm run generate:sitemap (also runs as part of npm run build).
 *
 * lastmod uses a content date when one exists, otherwise the latest git commit day.
 */
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import guides from '../src/data/guides.js';
import milestones from '../src/data/milestones.js';
import { getIndexableEntries } from '../src/seo/routes.js';
import { buildLlmsTxt } from '../src/seo/llms.js';
import { buildRobotsTxt } from '../src/seo/robots.js';
import { buildSitemapDocuments, withSitemapLastmod } from '../src/seo/sitemap.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, '..', 'public');

function gitCommitDay() {
  try {
    const day = execSync('git log -1 --format=%cs', { encoding: 'utf8' }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : '';
  } catch {
    return '';
  }
}

const entries = withSitemapLastmod(getIndexableEntries(guides, milestones), gitCommitDay());
const { files, urls } = buildSitemapDocuments(entries);

for (const file of files) {
  writeFileSync(join(publicDir, file.filename), file.xml);
  console.log(`Wrote ${file.filename} (${file.xml.length} bytes)`);
}

writeFileSync(join(publicDir, 'robots.txt'), buildRobotsTxt());
// The same page list, as plain text for AI assistants (llmstxt.org).
writeFileSync(join(publicDir, 'llms.txt'), buildLlmsTxt(entries));
console.log(`Wrote robots.txt, llms.txt and ${urls.length} sitemap URLs`);
