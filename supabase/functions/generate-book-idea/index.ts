import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import {
  composeBookIdea,
  parseModelContent,
  prepareIdeaJob,
  visionInstruction,
} from '../../../src/utils/bookIdeaLayout.js';
import { returnAllowance, takeAllowance } from '../_shared/aiAllowance.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function momentId(firstId) {
  return `moment-${firstId}`;
}

async function signedUrl(admin, bucket, path) {
  if (!path) return null;
  const { data, error } = await admin.storage.from(bucket).createSignedUrl(path, 600);
  if (error) return null;
  return data?.signedUrl || null;
}

async function askVision(instruction, images, key) {
  const content = [
    {
      type: 'text',
      text: `${instruction}\nPhoto ids: ${images.map((image) => image.id).join(', ')}. Reply with JSON only.`,
    },
    ...images.filter((image) => image.url).map((image) => ({
      type: 'image_url',
      image_url: { url: image.url },
    })),
  ];
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content }],
      max_tokens: 2000,
    }),
  });
  if (!res.ok) return { error: `The layout service returned ${res.status}.` };
  const payload = await res.json();
  const text = payload.choices?.[0]?.message?.content || '';
  return { model: parseModelContent(text) };
}

async function cleanBackground(imageUrl, photoId, secret) {
  if (!secret || !imageUrl) return null;
  const endpoint = Deno.env.get('CLEANUP_PHOTO_URL');
  if (!endpoint) return `cleaned/${photoId}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ imageUrl, photoId }),
  });
  if (!res.ok) return null;
  const body = await res.json().catch(() => ({}));
  return body.path || body.url || `cleaned/${photoId}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return json({ ok: true });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ message: 'Sign in to make this page.' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !anonKey || !serviceKey) {
      return json({ message: 'The layout service is not configured.' }, 500);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    const user = userData?.user;
    if (userError || !user?.id) return json({ message: 'Sign in to make this page.' }, 401);

    const body = await req.json().catch(() => ({}));
    const conceptId = body.conceptId;
    const requestedIds = Array.isArray(body.matchedPhotoIds) ? body.matchedPhotoIds.map(String) : [];
    const albumIds = requestedIds.filter((id) => !id.startsWith('moment-'));
    const momentIds = requestedIds
      .filter((id) => id.startsWith('moment-'))
      .map((id) => id.slice('moment-'.length));

    const admin = createClient(supabaseUrl, serviceKey);
    let babyProfileId = body.babyProfileId || null;
    if (babyProfileId) {
      const { data: profile } = await admin
        .from('baby_profiles')
        .select('id')
        .eq('id', babyProfileId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (!profile) babyProfileId = null;
    }

    const owned = [];
    if (albumIds.length) {
      const { data: rows, error } = await admin
        .from('album_photos')
        .select('id, photo_month, captured_at, storage_path, data_url')
        .eq('user_id', user.id)
        .in('id', albumIds);
      if (error) return json({ message: error.message }, 500);
      for (const row of rows || []) {
        const signed = row.storage_path
          ? await signedUrl(admin, 'album-photos', row.storage_path)
          : null;
        const dataUrl = typeof row.data_url === 'string'
          && (row.data_url.startsWith('http') || row.data_url.startsWith('data:image/'))
          ? row.data_url
          : null;
        owned.push({
          id: row.id,
          month: row.photo_month,
          capturedAt: row.captured_at,
          url: signed || dataUrl,
        });
      }
    }
    if (momentIds.length) {
      const { data: rows, error } = await admin
        .from('first_moments')
        .select('first_id, captured_at, storage_path')
        .eq('user_id', user.id)
        .in('first_id', momentIds);
      if (error) return json({ message: error.message }, 500);
      for (const row of rows || []) {
        owned.push({
          id: momentId(row.first_id),
          month: null,
          capturedAt: row.captured_at,
          url: await signedUrl(admin, 'first-moments', row.storage_path),
        });
      }
    }

    const visionKey = Deno.env.get('OPENAI_API_KEY');
    const job = prepareIdeaJob({
      conceptId,
      photoIds: requestedIds,
      ownedPhotos: owned,
      occasionId: body.occasionId,
      milestones: body.milestones,
      hasVisionKey: Boolean(visionKey),
    });
    if (!job.ok) return json({ message: job.message });

    let model = {};
    if (job.callModel) {
      // One parent can have IDEA_DAILY_LIMIT pages laid out by the AI a day (default 20).
      const over = await takeAllowance(admin, user.id, 'idea');
      if (over) return json({ message: over.message });
      const vision = await askVision(
        visionInstruction(conceptId),
        job.photos.map((photo) => ({ id: photo.id, url: photo.url })),
        visionKey,
      );
      if (vision.error) {
        await returnAllowance(admin, user.id, 'idea');
        return json({ message: vision.error });
      }
      model = vision.model || {};
    }

    const cleanupSecret = Deno.env.get('CLEANUP_PHOTO_SECRET');
    const cleanedById = {};
    if (conceptId === 'firstTastes' && cleanupSecret) {
      for (const item of model.photos || []) {
        if (!item?.busyBackground || !item.photoId) continue;
        const photo = job.photos.find((entry) => entry.id === item.photoId);
        const path = await cleanBackground(photo?.url, item.photoId, cleanupSecret);
        if (path) cleanedById[item.photoId] = path;
      }
    }

    const made = composeBookIdea({
      conceptId,
      photos: job.photos,
      model,
      occasionId: body.occasionId,
      milestones: body.milestones,
      cleanupAvailable: Boolean(cleanupSecret),
      cleanedById,
    });
    if (!made.ok) return json({ message: made.message });

    const now = new Date().toISOString();
    const { data: saved, error: saveError } = await admin
      .from('book_ideas')
      .upsert({
        user_id: user.id,
        baby_profile_id: babyProfileId,
        concept_id: conceptId,
        status: 'preview',
        matched_photo_ids: job.photos.map((photo) => photo.id),
        layout: made.layout,
        updated_at: now,
      }, { onConflict: 'user_id,baby_profile_id,concept_id' })
      .select('id')
      .single();
    if (saveError) return json({ message: saveError.message }, 500);

    const previewUrl = `/baby/book/ideas/made/${saved.id}`;
    await admin.from('book_ideas').update({ preview_url: previewUrl }).eq('id', saved.id);

    return json({
      status: 'preview',
      id: saved.id,
      previewUrl,
      layout: made.layout,
      message: 'Your preview is ready.',
    });
  } catch (error) {
    return json({ message: error?.message || 'The layout could not be made.' }, 500);
  }
});
