/**
 * POST { commentId } — called by the site right after a parent posts a comment
 * or a reply. Emails the person replied to and the post's writer.
 *
 * Only the comment's own writer can ask, only within ten minutes of writing it,
 * and each comment mails each person at most once. Someone who already got a
 * mail about this post in the last 30 minutes is not mailed again, so a busy
 * thread does not flood them. Nobody is mailed who turned these emails off.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { buildCommentEmail, recipientsFor } from '../_shared/commentEmail.js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const FRESH_MS = 10 * 60 * 1000;
const QUIET_MS = 30 * 60 * 1000;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function sendMail(to: string, mail: ReturnType<typeof buildCommentEmail>) {
  const apiKey = Deno.env.get('RESEND_API_KEY');
  if (!apiKey) throw new Error('RESEND_API_KEY not configured');
  const from = Deno.env.get('COMMUNITY_EMAIL_FROM') || 'Yarn Trails <hello@yarntrails.com>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      headers: mail.headers,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  return String(data.id || '');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'Unauthorized' }, 401);

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const siteUrl = (Deno.env.get('SITE_URL') || 'https://yarntrails.com').replace(/\/$/, '');

  const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: { user } } = await userClient.auth.getUser();
  if (!user?.id) return json({ error: 'Unauthorized' }, 401);

  const body = await req.json().catch(() => ({}));
  const commentId = typeof body?.commentId === 'string' ? body.commentId : '';
  if (!commentId) return json({ error: 'Missing comment' }, 400);

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  const { data: comment } = await admin
    .from('community_memory_comments')
    .select('id, memory_id, parent_id, text, author_name, author_id, created_at')
    .eq('id', commentId)
    .maybeSingle();
  if (!comment || comment.author_id !== user.id) return json({ error: 'Not your comment' }, 403);
  if (Date.now() - new Date(comment.created_at).getTime() > FRESH_MS) return json({ sent: 0, reason: 'old' });

  const { data: post } = await admin
    .from('community_memories')
    .select('id, slug, legacy_id, title, author_id, status')
    .eq('id', comment.memory_id)
    .maybeSingle();
  if (!post || post.status !== 'published') return json({ sent: 0, reason: 'post' });

  let parent: { author_id: string | null; text: string } | null = null;
  if (comment.parent_id) {
    const { data } = await admin
      .from('community_memory_comments')
      .select('author_id, text')
      .eq('id', comment.parent_id)
      .maybeSingle();
    parent = data;
  }

  const recipients = recipientsFor({
    authorId: user.id,
    parentAuthorId: parent?.author_id ?? null,
    postAuthorId: post.author_id ?? null,
  });

  const postUrl = `${siteUrl}/community/feed/${encodeURIComponent(post.slug || post.legacy_id || post.id)}#comments`;
  let sent = 0;

  for (const { userId, reason } of recipients) {
    // Their choice, made once so the mail can carry a link that turns it off.
    let { data: prefs } = await admin
      .from('community_email_prefs')
      .select('reply_emails, unsubscribe_token')
      .eq('user_id', userId)
      .maybeSingle();
    if (!prefs) {
      const { data: made } = await admin
        .from('community_email_prefs')
        .upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: false })
        .select('reply_emails, unsubscribe_token')
        .maybeSingle();
      prefs = made;
    }
    if (!prefs || prefs.reply_emails === false) continue;

    const since = new Date(Date.now() - QUIET_MS).toISOString();
    const { count: recent } = await admin
      .from('community_comment_emails')
      .select('id', { count: 'exact', head: true })
      .eq('recipient_id', userId)
      .eq('memory_id', post.id)
      .eq('status', 'sent')
      .gte('created_at', since);

    // Claim this mail first; a second call for the same comment stops here.
    const { data: claim, error: claimError } = await admin
      .from('community_comment_emails')
      .insert({
        comment_id: comment.id,
        memory_id: post.id,
        recipient_id: userId,
        reason,
        status: (recent || 0) > 0 ? 'skipped' : 'pending',
      })
      .select('id, status')
      .maybeSingle();
    if (claimError || !claim || claim.status !== 'pending') continue;

    const { data: account } = await admin.auth.admin.getUserById(userId);
    const to = account?.user?.email;
    if (!to) {
      await admin.from('community_comment_emails').update({ status: 'skipped', error: 'no email' }).eq('id', claim.id);
      continue;
    }

    const { data: profile } = await admin.from('profiles').select('display_name').eq('id', userId).maybeSingle();

    const mail = buildCommentEmail({
      reason,
      writerName: comment.author_name,
      recipientName: profile?.display_name || null,
      postTitle: post.title,
      commentText: comment.text,
      repliedToText: reason === 'reply' ? parent?.text : null,
      postUrl,
      offUrl: `${siteUrl}/newsletter/unsubscribe?type=replies&token=${prefs.unsubscribe_token}`,
    });

    try {
      const providerId = await sendMail(to, mail);
      await admin.from('community_comment_emails').update({ status: 'sent', provider_id: providerId }).eq('id', claim.id);
      sent += 1;
    } catch (err) {
      await admin
        .from('community_comment_emails')
        .update({ status: 'failed', error: String((err as Error)?.message || err).slice(0, 500) })
        .eq('id', claim.id);
    }
  }

  return json({ sent });
});
