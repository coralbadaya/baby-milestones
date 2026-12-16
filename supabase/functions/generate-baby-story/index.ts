/**
 * Writes one month's story for a signed-in parent.
 *
 * The writer is given the baby's name, the month, the dream or folk tale and
 * tone the parent picked, the parent's own notes about the month, and up to
 * three of that month's photos (only photos that belong to the caller).
 * Nothing is saved here: the browser saves the story it gets back.
 *
 * Secrets: OPENAI_API_KEY. Without it the answer is 503 `writer_off`, and the
 * browser says so instead of passing off a template as a written story.
 *
 * One parent can have STORY_DAILY_LIMIT stories written a day (default 10);
 * past that the answer is 429 `daily_limit`.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import {
  buildStoryMessages,
  parseStoryReply,
  STORY_PHOTOS_MAX,
} from '../../../src/utils/storyPrompt.js';
import { returnAllowance, takeAllowance } from '../_shared/aiAllowance.ts';
import { callerId } from '../_shared/caller.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MODEL = Deno.env.get('STORY_MODEL') || 'gpt-4o';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

type Photo = { url: string; caption: string };

/** The caller's own photos for this story, as short-lived links the writer can open. */
async function ownedPhotos(admin: ReturnType<typeof createClient>, userId: string, ids: string[]): Promise<Photo[]> {
  if (!ids.length) return [];
  // Every column is asked for, so this also works on a database without `caption`.
  const { data: rows, error } = await admin
    .from('album_photos')
    .select('*')
    .eq('user_id', userId)
    .in('id', ids);
  if (error || !rows) return [];

  const photos: Photo[] = [];
  for (const row of rows as Record<string, unknown>[]) {
    let url: string | null = null;
    if (typeof row.storage_path === 'string' && row.storage_path) {
      const { data } = await admin.storage.from('album-photos').createSignedUrl(row.storage_path, 600);
      url = data?.signedUrl || null;
    }
    if (!url && typeof row.data_url === 'string' && /^(https:|data:image\/)/.test(row.data_url)) {
      url = row.data_url;
    }
    if (url) photos.push({ url, caption: typeof row.caption === 'string' ? row.caption : '' });
  }
  return photos;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!authHeader || !supabaseUrl || !anonKey || !serviceKey) {
      return json({ code: 'signed_out', message: 'Sign in to have a story written.' }, 401);
    }
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    // Checked here, not by a trip to the sign-in service (see _shared/caller.ts).
    const userId = await callerId(req, supabaseUrl, userClient);
    if (!userId) return json({ code: 'signed_out', message: 'Sign in to have a story written.' }, 401);
    const user = { id: userId };

    const openaiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiKey) {
      return json({ code: 'writer_off', message: 'The story writer is not switched on yet.' }, 503);
    }

    const body = await req.json().catch(() => ({}));
    const photoIds = (Array.isArray(body.photoIds) ? body.photoIds : [])
      .map(String)
      .filter((id: string) => /^[0-9a-f-]{36}$/i.test(id))
      .slice(0, STORY_PHOTOS_MAX);
    const admin = createClient(supabaseUrl, serviceKey);
    const over = await takeAllowance(admin, user.id, 'story');
    if (over) return json(over, 429);
    const photos = await ownedPhotos(admin, user.id, photoIds);

    const { system, user: ask, languages } = buildStoryMessages({
      babyName: body.babyName,
      babyAgeMonths: body.babyAgeMonths,
      language: body.language,
      sceneId: body.sceneId,
      folkTemplateId: body.folkTemplateId,
      persona: body.persona,
      notes: body.notes,
      photoCaptions: photos.map((photo) => photo.caption),
      photoCount: photos.length,
    });

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${openaiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        response_format: { type: 'json_object' },
        temperature: 0.9,
        max_tokens: 1800,
        messages: [
          { role: 'system', content: system },
          {
            role: 'user',
            content: [
              { type: 'text', text: ask },
              ...photos.map((photo) => ({ type: 'image_url', image_url: { url: photo.url, detail: 'low' } })),
            ],
          },
        ],
      }),
    });
    if (!res.ok) {
      console.error('story writer', res.status, (await res.text()).slice(0, 300));
      await returnAllowance(admin, user.id, 'story');
      return json({ code: 'writer_failed', message: 'The story could not be written just now. Please try again.' }, 502);
    }
    const payload = await res.json();
    const story = parseStoryReply(payload.choices?.[0]?.message?.content || '', languages);
    if (!story) {
      await returnAllowance(admin, user.id, 'story');
      return json({ code: 'writer_failed', message: 'The story could not be written just now. Please try again.' }, 502);
    }

    return json({
      ...story,
      persona: typeof body.persona === 'string' ? body.persona : 'gentle',
      artStyle: typeof body.artStyle === 'string' ? body.artStyle : 'watercolor',
      sceneId: body.folkTemplateId ? null : (body.sceneId || null),
      written: { by: 'ai', photos: photos.length, notes: Boolean(String(body.notes || '').trim()) },
    });
  } catch (e) {
    console.error('generate-baby-story', e);
    return json({ code: 'writer_failed', message: 'The story could not be written just now. Please try again.' }, 500);
  }
});
