/**
 * Taking a story out of the app: as words to paste, as a page to print or
 * save as a PDF, and as a picture to send. Each is made in the browser from
 * the story as the parent sees it.
 */

const esc = (text) => String(text ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const pageTexts = (story) => (story?.pages || [])
  .map((page) => String(page?.text ?? '').trim())
  .filter(Boolean);

/** "Month 10 · Mira", or just the month with no name. */
export function storyByline({ month, babyName } = {}) {
  const name = String(babyName ?? '').trim();
  const real = name && !/^(your |our )?little one$/i.test(name) ? name : '';
  return [month ? `Month ${month}` : '', real].filter(Boolean).join(' · ');
}

/** The story as plain words, for a message or a note. */
export function storyPlainText({ story, month, babyName } = {}) {
  const lines = [String(story?.title || 'A story').trim()];
  const byline = storyByline({ month, babyName });
  if (byline) lines.push(byline);
  lines.push('', ...pageTexts(story).flatMap((text) => [text, '']));
  return lines.join('\n').trim();
}

/** A file name from the story's title: "cruising-month-10". */
export function storyFileName({ story, month } = {}, ext = '') {
  const base = String(story?.title || 'story')
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 40) || 'story';
  return `${base}${month ? `-month-${month}` : ''}${ext ? `.${ext}` : ''}`;
}

/**
 * The story as one printable page (A4 or Letter): its photo, title and words.
 * Saved as a PDF from the print screen.
 */
export function storyPrintHtml({ story, month, babyName, photoUrl = '', language = 'en' } = {}) {
  const byline = storyByline({ month, babyName });
  const rtl = language === 'ar';
  return `<!DOCTYPE html>
<html lang="${esc(language)}"${rtl ? ' dir="rtl"' : ''}>
<head>
<meta charset="utf-8">
<title>${esc(story?.title || 'A story')}</title>
<style>
  @page { margin: 18mm 20mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #2a2140; font-family: 'Newsreader', Georgia, 'Times New Roman', serif; }
  .sheet { max-width: 150mm; margin: 0 auto; text-align: center; }
  img { display: block; width: 100%; max-height: 95mm; object-fit: cover; border-radius: 6mm; margin: 0 0 9mm; }
  .by { margin: 0; font: 700 9pt/1 system-ui, -apple-system, 'Segoe UI', sans-serif; letter-spacing: 0.16em; text-transform: uppercase; color: #6b4fc8; }
  h1 { margin: 3mm 0 7mm; font-size: 26pt; font-weight: 600; line-height: 1.12; }
  p.page { margin: 0 0 5mm; font-size: 13.5pt; line-height: 1.6; text-wrap: pretty; }
  p.page:first-of-type { font-style: italic; }
  .mark { margin-top: 10mm; font: 8pt/1 system-ui, -apple-system, 'Segoe UI', sans-serif; letter-spacing: 0.08em; color: #8a829c; }
</style>
</head>
<body>
<main class="sheet">
${photoUrl ? `<img src="${esc(photoUrl)}" alt="">` : ''}
${byline ? `<p class="by">${esc(byline)}</p>` : ''}
<h1>${esc(story?.title || 'A story')}</h1>
${pageTexts(story).map((text) => `<p class="page">${esc(text)}</p>`).join('\n')}
<p class="mark">Made with Yarn Trails · yarntrails.com</p>
</main>
</body>
</html>`;
}

/** Open the print screen for a document, without leaving the page. */
export function printHtml(html) {
  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    const done = () => {
      setTimeout(() => frame.remove(), 1000);
      resolve();
    };
    frame.onload = async () => {
      const view = frame.contentWindow;
      if (!view) { done(); return; }
      // Wait for the photo, so the printed page is not missing it.
      const pictures = [...view.document.images];
      await Promise.all(pictures.map((img) => (img.complete ? null : new Promise((ok) => { img.onload = ok; img.onerror = ok; }))));
      view.onafterprint = done;
      view.focus();
      view.print();
      // Some phones never say the print screen closed.
      setTimeout(done, 60000);
    };
    frame.srcdoc = html;
    document.body.append(frame);
  });
}

/**
 * Break text into lines that fit. `measure` returns the width of a string.
 * Works for scripts without spaces too: a word too long for a line is cut.
 */
export function wrapLines(text, maxWidth, measure) {
  const lines = [];
  let row = '';
  const push = (word) => {
    const trial = row ? `${row} ${word}` : word;
    if (measure(trial) <= maxWidth) {
      row = trial;
      return;
    }
    if (row) lines.push(row);
    row = '';
    let rest = word;
    while (measure(rest) > maxWidth && rest.length > 1) {
      let cut = rest.length - 1;
      while (cut > 1 && measure(rest.slice(0, cut)) > maxWidth) cut -= 1;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    row = rest;
  };
  String(text ?? '').split(/\s+/).filter(Boolean).forEach(push);
  if (row) lines.push(row);
  return lines;
}

async function loadPicture(url) {
  if (!url) return null;
  try {
    // Fetched, so a photo kept on another address can still be drawn and saved.
    const blob = url.startsWith('data:') ? null : await (await fetch(url)).blob();
    const src = blob ? URL.createObjectURL(blob) : url;
    const img = new Image();
    img.decoding = 'async';
    await new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; img.src = src; });
    return img;
  } catch {
    return null;
  }
}

const W = 1080;
const H = 1350;
const PAD = 84;
const INK = '#1f1836';
const LILAC = '#6b4fc8';

/**
 * The story as a picture (1080 × 1350, the size a phone shows whole): the
 * month's own photo on top when there is one, then the title and the words.
 * The words shrink until the whole story fits.
 *
 * @returns {Promise<Blob>} a PNG
 */
export async function storyCardImage({ story, month, babyName, photoUrl = '' } = {}) {
  const serif = "'Newsreader', Georgia, serif";
  const sans = "'Manrope', system-ui, -apple-system, 'Segoe UI', sans-serif";
  try {
    await Promise.all([document.fonts?.load(`600 60px ${serif}`), document.fonts?.load(`400 40px ${serif}`)]);
  } catch {
    /* the fallback face is fine */
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const picture = await loadPicture(photoUrl);

  const paper = ctx.createLinearGradient(0, 0, W, H);
  paper.addColorStop(0, '#fbf6ee');
  paper.addColorStop(1, '#f3ecfb');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);

  let top = PAD;
  if (picture) {
    const ph = 560;
    const scale = Math.max(W / picture.width, ph / picture.height);
    const dw = picture.width * scale;
    const dh = picture.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, ph);
    ctx.clip();
    ctx.drawImage(picture, (W - dw) / 2, (ph - dh) / 2, dw, dh);
    ctx.restore();
    top = ph + 70;
  } else if (month) {
    // No photo of their own: the month's number, large and faint, as on its page.
    ctx.fillStyle = 'rgba(107, 79, 200, 0.12)';
    ctx.font = `700 420px ${sans}`;
    ctx.textAlign = 'right';
    ctx.fillText(String(month), W - 40, 380);
    top = 300;
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const byline = storyByline({ month, babyName });
  if (byline) {
    ctx.fillStyle = LILAC;
    ctx.font = `700 30px ${sans}`;
    try { ctx.letterSpacing = '4px'; } catch { /* older browsers */ }
    ctx.fillText(byline.toUpperCase(), PAD, top);
    try { ctx.letterSpacing = '0px'; } catch { /* older browsers */ }
    top += 76;
  }

  const width = W - PAD * 2;
  const measure = (text) => ctx.measureText(text).width;
  const title = String(story?.title || 'A story');
  const texts = pageTexts(story);
  const floor = H - 110;

  // Find the largest type at which the title and every page fit.
  let titleSize = 84;
  let size = 44;
  let layout = null;
  for (; size >= 22; size -= 2, titleSize = Math.max(54, titleSize - 3)) {
    ctx.font = `600 ${titleSize}px ${serif}`;
    const titleLines = wrapLines(title, width, measure);
    ctx.font = `400 ${size}px ${serif}`;
    const paragraphs = texts.map((text) => wrapLines(text, width, measure));
    const lineHeight = Math.round(size * 1.48);
    const gap = Math.round(size * 0.62);
    const height = titleLines.length * titleSize * 1.1 + 24
      + paragraphs.reduce((sum, lines) => sum + lines.length * lineHeight + gap, 0);
    layout = { titleLines, paragraphs, lineHeight, gap };
    if (top + height <= floor) break;
  }

  ctx.fillStyle = INK;
  ctx.font = `600 ${titleSize}px ${serif}`;
  let y = top;
  for (const line of layout.titleLines) {
    ctx.fillText(line, PAD, y);
    y += titleSize * 1.1;
  }
  y += 24;
  ctx.font = `400 ${size}px ${serif}`;
  for (const lines of layout.paragraphs) {
    for (const line of lines) {
      if (y > floor) break;
      ctx.fillText(line, PAD, y);
      y += layout.lineHeight;
    }
    y += layout.gap;
  }

  ctx.fillStyle = 'rgba(42, 33, 64, 0.55)';
  ctx.font = `600 26px ${sans}`;
  ctx.fillText('Yarn Trails · yarntrails.com', PAD, H - 56);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made.'))), 'image/png');
  });
}

/** Save a file to the phone. */
export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * Hand a file to the phone's share sheet (WhatsApp, Messages, Photos); where
 * there is none, save it instead. Returns 'shared', 'saved' or 'cancelled'.
 */
export async function shareOrSave(blob, filename, { title = '', text = '' } = {}) {
  try {
    const file = new File([blob], filename, { type: blob.type });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title, text });
      return 'shared';
    }
  } catch (error) {
    if (error?.name === 'AbortError') return 'cancelled';
  }
  saveBlob(blob, filename);
  return 'saved';
}
