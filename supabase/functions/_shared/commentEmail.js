/**
 * Who hears about a new community comment, and the mail they get.
 * Plain JavaScript with no Deno or browser calls, so the site's tests run it too.
 */

/**
 * The people to email about a comment, without its writer and without repeats.
 * A reply tells the person replied to first; the post's writer hears about
 * every comment and reply on their post.
 * @param {{ authorId: string, parentAuthorId?: string | null, postAuthorId?: string | null }} who
 * @returns {{ userId: string, reason: 'reply' | 'post' }[]}
 */
export function recipientsFor({ authorId, parentAuthorId, postAuthorId }) {
  const out = [];
  const add = (userId, reason) => {
    if (!userId || userId === authorId || out.some((r) => r.userId === userId)) return;
    out.push({ userId, reason });
  };
  add(parentAuthorId, 'reply');
  add(postAuthorId, 'post');
  return out;
}

export function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** "Priya", not "Priya Sharma"; a stand-in when there is no name. */
export function firstName(name, fallback = 'A parent') {
  const first = String(name || '').trim().split(/\s+/)[0];
  return first || fallback;
}

function clip(text, max) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
}

/**
 * The mail itself.
 * @param {{
 *   reason: 'reply' | 'post',
 *   writerName: string,
 *   recipientName?: string | null,
 *   postTitle: string,
 *   commentText: string,
 *   repliedToText?: string | null,
 *   postUrl: string,
 *   offUrl: string,
 *   year?: number,
 * }} opts
 * @returns {{ subject: string, html: string, text: string, headers: Record<string, string> }}
 */
export function buildCommentEmail({
  reason,
  writerName,
  recipientName,
  postTitle,
  commentText,
  repliedToText,
  postUrl,
  offUrl,
  year = new Date().getFullYear(),
}) {
  const writer = firstName(writerName);
  const title = clip(postTitle, 80);
  const said = clip(commentText, 600);
  const theirs = repliedToText ? clip(repliedToText, 160) : '';
  const hello = recipientName ? `Hi ${firstName(recipientName, '')},` : 'Hi,';

  const subject = reason === 'reply'
    ? `${writer} replied to your comment on “${title}”`
    : `${writer} commented on your post “${title}”`;
  const lead = reason === 'reply'
    ? `${writer} replied to your comment on <strong>${escapeHtml(title)}</strong>.`
    : `${writer} commented on your post <strong>${escapeHtml(title)}</strong>.`;
  const leadText = reason === 'reply'
    ? `${writer} replied to your comment on “${title}”.`
    : `${writer} commented on your post “${title}”.`;

  const quoteYours = theirs
    ? `<p style="margin:0 0 12px;padding:10px 14px;border-left:3px solid #e8dff5;color:#8a8290;font-size:14px;line-height:1.5;">You wrote: ${escapeHtml(theirs)}</p>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:#faf6f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2d1f4e;">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(clip(commentText, 110))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf6f2;">
<tr><td align="center" style="padding:28px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border-radius:20px;">
<tr><td style="padding:26px 28px 8px;">
<a href="https://yarntrails.com" style="text-decoration:none;font-size:20px;font-weight:700;color:#c2410c;">Yarn Trails</a>
</td></tr>
<tr><td style="padding:12px 28px 4px;font-size:16px;line-height:1.55;">
<p style="margin:0 0 12px;">${escapeHtml(hello)}</p>
<p style="margin:0 0 16px;">${lead}</p>
${quoteYours}
<p style="margin:0 0 20px;padding:14px 16px;border-radius:14px;background:#f6f1ec;font-size:15px;line-height:1.55;"><strong>${escapeHtml(writer)}:</strong> ${escapeHtml(said)}</p>
<p style="margin:0 0 26px;"><a href="${escapeHtml(postUrl)}" style="display:inline-block;padding:13px 22px;border-radius:999px;background:#3d2a6b;color:#ffffff;font-weight:700;text-decoration:none;">Reply on Yarn Trails</a></p>
</td></tr>
<tr><td style="padding:16px 28px 24px;border-top:1px solid #f1ebe5;font-size:12px;line-height:1.5;color:#8a8290;">
You get this because you posted or commented in the Yarn Trails Mom Feed.
<a href="${escapeHtml(offUrl)}" style="color:#8a8290;">Stop these emails</a>.<br>© ${year} Yarn Trails
</td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    hello,
    '',
    leadText,
    theirs ? `\nYou wrote: ${theirs}` : '',
    '',
    `${writer}: ${said}`,
    '',
    `Reply on Yarn Trails: ${postUrl}`,
    '',
    '—',
    `Stop these emails: ${offUrl}`,
  ].filter((line, i, all) => !(line === '' && all[i - 1] === '')).join('\n');

  return {
    subject,
    html,
    text,
    headers: {
      'List-Unsubscribe': `<${offUrl}>`,
    },
  };
}
