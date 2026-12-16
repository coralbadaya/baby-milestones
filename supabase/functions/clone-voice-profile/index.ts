/**
 * Turns a parent's recording into a voice that can read their stories.
 *
 * The caller must own the profile. The recording is read from the private
 * `voice-notes` bucket and sent to ElevenLabs; the voice it returns is saved
 * on the profile. Every outcome is reported, so the app can say what happened
 * instead of leaving the parent with a voice that never arrives.
 *
 * Secret: ELEVENLABS_API_KEY. Without it the answer is 503 `voice_off`.
 * One parent can make their voice VOICE_DAILY_LIMIT times a day (default 3).
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { returnAllowance, takeAllowance } from '../_shared/aiAllowance.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

const EXTENSIONS: Record<string, string> = {
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!authHeader || !supabaseUrl || !anonKey || !serviceKey) {
      return json({ ok: false, code: 'signed_out', message: 'Sign in to record your voice.' }, 401);
    }
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await userClient.auth.getUser();
    const user = userData?.user;
    if (!user?.id) return json({ ok: false, code: 'signed_out', message: 'Sign in to record your voice.' }, 401);

    const { profileId } = await req.json().catch(() => ({}));
    const admin = createClient(supabaseUrl, serviceKey);
    const { data: profile } = await admin
      .from('voice_profiles')
      .select('*')
      .eq('id', String(profileId || ''))
      .eq('owner_user_id', user.id)
      .maybeSingle();
    if (!profile) return json({ ok: false, code: 'not_found', message: 'That voice was not found.' }, 404);
    if (!profile.sample_storage_path) {
      return json({ ok: false, code: 'no_sample', message: 'Record your voice first.' }, 400);
    }

    const apiKey = Deno.env.get('ELEVENLABS_API_KEY');
    if (!apiKey) {
      return json({ ok: false, code: 'voice_off', message: 'Your recording is saved. Reading in your own voice is not switched on yet.' }, 503);
    }

    const { data: file, error: downloadErr } = await admin.storage
      .from('voice-notes')
      .download(profile.sample_storage_path);
    if (downloadErr || !file) {
      return json({ ok: false, code: 'no_sample', message: 'Your recording could not be opened. Please record again.' }, 400);
    }

    const over = await takeAllowance(admin, user.id, 'voice');
    if (over) return json({ ok: false, ...over }, 429);

    const type = (file.type || 'audio/webm').split(';')[0];
    const form = new FormData();
    form.append('name', `Yarn Trails ${String(profile.id).slice(0, 8)}`);
    form.append('description', 'A parent reading bedtime stories. Made in Yarn Trails with their consent.');
    form.append('files', new File([file], `sample.${EXTENSIONS[type] || 'webm'}`, { type }));
    form.append('remove_background_noise', 'true');

    const res = await fetch('https://api.elevenlabs.io/v1/voices/add', {
      method: 'POST',
      headers: { 'xi-api-key': apiKey },
      body: form,
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300);
      console.error('voice clone', res.status, detail);
      await returnAllowance(admin, user.id, 'voice');
      // The voice service will not make voices for this account (its plan, its key, or
      // its voice slots): nothing the parent can fix. Their recording stays saved.
      if (res.status === 401 || /paid_plan_required|can_not_use_instant_voice_cloning|voice_limit_reached|quota_exceeded/i.test(detail)) {
        return json({ ok: false, code: 'voice_off', message: 'Your recording is saved. Reading in your own voice is not switched on yet.' }, 503);
      }
      const tooShort = /too short|duration|at least/i.test(detail);
      return json({
        ok: false,
        code: tooShort ? 'too_short' : 'clone_failed',
        message: tooShort
          ? 'That recording was too short. Read for at least 30 seconds.'
          : 'Your voice could not be made from that recording. Try again somewhere quiet.',
      }, 502);
    }
    const voiceId = (await res.json()).voice_id;
    if (!voiceId) return json({ ok: false, code: 'clone_failed', message: 'Your voice could not be made. Please try again.' }, 502);

    // A new recording replaces the old voice, so old voices do not pile up.
    if (profile.clone_provider_id && profile.clone_provider_id !== voiceId) {
      await fetch(`https://api.elevenlabs.io/v1/voices/${profile.clone_provider_id}`, {
        method: 'DELETE',
        headers: { 'xi-api-key': apiKey },
      }).catch(() => {});
    }

    const { data: saved, error: saveErr } = await admin
      .from('voice_profiles')
      .update({ clone_provider_id: voiceId, status: 'active' })
      .eq('id', profile.id)
      .select()
      .single();
    if (saveErr || !saved) {
      return json({ ok: false, code: 'clone_failed', message: 'Your voice was made but could not be saved. Please try again.' }, 500);
    }

    return json({ ok: true, profile: saved, message: 'Your voice is ready.' });
  } catch (e) {
    console.error('clone-voice-profile', e);
    return json({ ok: false, code: 'clone_failed', message: 'Your voice could not be made. Please try again.' }, 500);
  }
});
