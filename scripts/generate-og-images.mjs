/**
 * A share image for every public page (plan P1-15): 1200×630 JPEGs in
 * public/og/, named by page (home.jpg, month-6.jpg, guides-….jpg, baby.jpg).
 * The prerender points each page's og:image and twitter:image at its file.
 *
 * Drawn in headless Chrome with the brand fonts from scripts/og-fonts/ (OFL),
 * so the type matches the site exactly. The images are committed; run this
 * locally after adding pages or changing titles:
 *   node scripts/generate-og-images.mjs        (CHROME_PATH=… to use another Chrome)
 */
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import guides from '../src/data/guides.js';
import milestones from '../src/data/milestones.js';
import { getIndexableEntries } from '../src/seo/routes.js';
import { GUIDE_THEMES, resolveGuideTheme } from '../src/data/guideThemes.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'og');
const fontsDir = join(root, 'scripts', 'og-fonts');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const W = 1200;
const H = 630;

/** Page path → file name (no extension). */
export function ogKey(path) {
  if (path === '/') return 'home';
  return path.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/-+$/, '').toLowerCase();
}

const HUBS = {
  '/baby': ['My Baby', 'milestones'],
  '/milestones': ['Milestones', 'milestones'],
  '/progress': ['Progress', 'milestones'],
  '/vaccination': ['Vaccines', 'vaccines'],
  '/mom-care': ['My Care', 'mom'],
  '/essentials': ['Essentials', 'care'],
  '/shopping': ['Essentials', 'care'],
  '/travel': ['Travel', 'care'],
  '/guides': ['Guides', 'default'],
  '/premium': ['Plus', 'memories'],
};

function describe(entry) {
  const { path } = entry;
  if (path === '/') return { eyebrow: 'Free · Newborn to 3 years', title: 'See this month with your baby.', theme: GUIDE_THEMES.milestones };
  const month = /^\/month\/(\d+)$/.exec(path);
  if (month) {
    const data = milestones.find((m) => m.month === Number(month[1]));
    return { eyebrow: `Month ${month[1]} · Baby milestones`, title: data?.title || `Month ${month[1]}`, theme: GUIDE_THEMES.milestones };
  }
  const guide = guides.find((g) => `/guides/${g.slug}` === path);
  if (guide) return { eyebrow: 'Guide', title: guide.title, theme: resolveGuideTheme(guide) };
  const [eyebrow, themeId] = HUBS[path] || ['Yarn Trails', 'default'];
  return { eyebrow, title: entry.title || 'Yarn Trails', theme: GUIDE_THEMES[themeId] || GUIDE_THEMES.default };
}

const font = (file) => `data:font/ttf;base64,${readFileSync(join(fontsDir, file)).toString('base64')}`;
const logo = `data:image/svg+xml;base64,${readFileSync(join(root, 'public', 'brand', 'yarntrails-logo.svg')).toString('base64')}`;

const page = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Display'; font-weight: 800; src: url(${font('bricolage-grotesque-latin-800-normal.ttf')}); }
@font-face { font-family: 'Body'; font-weight: 800; src: url(${font('manrope-latin-800-normal.ttf')}); }
html, body { margin: 0; }
.card { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: #FBF8F4; color: #1F1836; }
.blob { position: absolute; border-radius: 50%; background: var(--surface); }
.b1 { width: 620px; height: 620px; right: -190px; top: -190px; }
.b2 { width: 300px; height: 300px; right: -80px; bottom: -80px; opacity: .7; }
.edge { position: absolute; left: 0; top: 0; bottom: 0; width: 18px; background: var(--accent); }
.logo { position: absolute; left: 80px; top: 64px; width: 380px; }
.copy { position: absolute; left: 82px; right: 210px; top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: center; }
.eyebrow { font: 800 26px/1 'Body'; letter-spacing: .12em; text-transform: uppercase; color: var(--accent); margin: 40px 0 20px; }
.title { font: 800 var(--size)/1.04 'Display'; letter-spacing: -0.03em; margin: 0; }
.site { position: absolute; left: 84px; bottom: 56px; font: 800 26px/1 'Body'; color: #4E4763; }
</style></head><body><div class="card" id="card">
<span class="blob b1"></span><span class="blob b2"></span><span class="edge"></span>
<img class="logo" src="${logo}" alt="">
<div class="copy"><p class="eyebrow" id="eyebrow"></p><h1 class="title" id="title"></h1></div>
<span class="site">yarntrails.com</span>
</div></body></html>`;

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function main() {
  mkdirSync(outDir, { recursive: true });
  const profile = mkdtempSync(join(tmpdir(), 'og-chrome-'));
  const port = 9300 + Math.floor(Math.random() * 400);
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  try {
    let wsUrl;
    for (let i = 0; i < 60 && !wsUrl; i += 1) {
      try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* starting */ }
      if (!wsUrl) await sleep(200);
    }
    const sock = new WebSocket(wsUrl);
    await new Promise((r) => sock.once('open', r));
    let id = 0;
    const pending = new Map();
    sock.on('message', (raw) => { const m = JSON.parse(raw); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
    const send = (method, params = {}) => new Promise((resolve) => { id += 1; pending.set(id, resolve); sock.send(JSON.stringify({ id, method, params })); });
    const evaluate = (expression) => send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });

    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    const frame = (await send('Page.getFrameTree')).result.frameTree.frame.id;
    await send('Page.setDocumentContent', { frameId: frame, html: page });
    await evaluate('document.fonts.ready.then(() => true)');

    const entries = getIndexableEntries(guides, milestones);
    let bytes = 0;
    for (const entry of entries) {
      const { eyebrow, title, theme } = describe(entry);
      const size = title.length > 60 ? 60 : title.length > 36 ? 70 : 84;
      await evaluate(`(() => {
        const card = document.getElementById('card');
        card.style.setProperty('--accent', ${JSON.stringify(theme.accent)});
        card.style.setProperty('--surface', ${JSON.stringify(theme.surface || '#EFEAF7')});
        card.style.setProperty('--size', '${size}px');
        document.getElementById('eyebrow').textContent = ${JSON.stringify(eyebrow)};
        document.getElementById('title').textContent = ${JSON.stringify(title)};
        return document.fonts.ready.then(() => true);
      })()`);
      const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
      const jpg = Buffer.from(shot.result.data, 'base64');
      writeFileSync(join(outDir, `${ogKey(entry.path)}.jpg`), jpg);
      bytes += jpg.length;
    }
    writeFileSync(join(outDir, 'index.json'), `${JSON.stringify(entries.map((e) => ogKey(e.path)).sort())}\n`);
    console.log(`Wrote ${entries.length} share images to public/og/ (${Math.round(bytes / 1024)} KB)`);
    sock.close();
  } finally {
    chrome.kill();
    await sleep(300);
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 3 }); } catch { /* the OS cleans temp folders */ }
  }
}

await main();
