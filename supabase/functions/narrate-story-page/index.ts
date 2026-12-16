/**
 * Reads one page of a story aloud and returns the sound (MP3).
 *
 * Two kinds of voice:
 *  - a storyteller voice (`voice`: warm, calm, storybook, deep), from Gemini
 *    speech (secret GEMINI_API_KEY; model GEMINI_SPEECH_MODEL, default
 *    gemini-3.8-flash-tts). If Gemini fails before any sound has come, or has
 *    no key, OpenAI reads instead (OPENAI_API_KEY), in its own voice of the
 *    same name, until its speech model shuts down on 6 January 2027.
 *  - the parent's own voice (`profileId`), from ElevenLabs. The profile must
 *    belong to the caller. Secret: ELEVENLABS_API_KEY.
 *
 * Only for signed-in parents, one page at a time, and NARRATION_DAILY_LIMIT
 * pages a day each (default 150; past that the answer is 429 `daily_limit`).
 * The browser keeps each page it has heard, so replaying costs nothing.
 *
 * Speed. A parent is waiting in silence, so: the caller is checked here and
 * not by a trip to the sign-in service; a storyteller's sound is passed on
 * as it is made (`format: "pcm"`: raw 24 kHz, 16-bit, one channel), so the
 * browser can start playing the first fraction of a second while the rest
 * arrives; and `{ "warm": true }` wakes the function before the first tap.
 * Without `format` the answer is a whole MP3 from OpenAI, as older copies of
 * the app expect. With no key at all the answer is 503 `voice_off`, and the
 * browser reads with the phone's own voice.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import {
  getStoryVoice,
  NARRATION_STYLE,
  NARRATION_TEXT_MAX,
} from '../../../src/utils/storyPrompt.js';
import { GEMINI_SPEECH_MODEL, GEMINI_SPEECH_URL, geminiSoundPieces, geminiSpeechBody } from '../../../src/utils/geminiSpeech.js';
import { returnAllowance, takeAllowance } from '../_shared/aiAllowance.ts';
import { callerId, warmCaller } from '../_shared/caller.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  // The browser asks permission once a day, not before every page.
  'Access-Control-Max-Age': '86400',
};

const SPEECH_MODEL = Deno.env.get('STORY_SPEECH_MODEL') || 'gpt-4o-mini-tts';
const GEMINI_MODEL = Deno.env.get('GEMINI_SPEECH_MODEL') || GEMINI_SPEECH_MODEL;
const PCM_HEADERS = { ...corsHeaders, 'Content-Type': 'audio/pcm;rate=24000;channels=1', 'Cache-Control': 'no-store' };

/**
 * A storyteller's page from Gemini, as raw sound passed on as it arrives.
 * Waits for the first piece before answering, so a failure at the start can
 * still be handed to OpenAI. Null when Gemini cannot read it.
 */
async function geminiPage(key: string, text: string, voice: string): Promise<Response | null> {
  try {
    const res = await fetch(GEMINI_SPEECH_URL, {
      method: 'POST',
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify(geminiSpeechBody({ text, voice, style: NARRATION_STYLE, model: GEMINI_MODEL })),
    });
    if (!res.ok || !res.body) {
      console.error('gemini storyteller', res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const pieces = geminiSoundPieces(res.body);
    const first = await pieces.next();
    if (first.done) return null;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(first.value);
      },
      async pull(controller) {
        try {
          const next = await pieces.next();
          if (next.done) controller.close();
          else controller.enqueue(next.value);
        } catch (e) {
          // Cut off mid-page: what has come is played, and the page ends there.
          console.error('gemini storyteller, mid-page', e);
          controller.close();
        }
      },
      cancel() {
        pieces.return?.(undefined);
      },
    });
    return new Response(stream, { headers: PCM_HEADERS });
  } catch (e) {
    console.error('gemini storyteller', e);
    return null;
  }
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function sound(audio: ArrayBuffer) {
  return new Response(audio, {
    headers: { ...corsHeaders, 'Content-Type': 'audio/mpeg', 'Cache-Control': 'private, max-age=31536000' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!authHeader || !supabaseUrl || !anonKey || !serviceKey) {
      return json({ code: 'signed_out', message: 'Sign in to hear the storyteller.' }, 401);
    }
    const body = await req.json().catch(() => ({}));
    // Asked before the first tap, so the tap itself does not wait for the function to wake.
    if (body.warm) {
      await warmCaller(supabaseUrl);
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const userId = await callerId(req, supabaseUrl, userClient);
    if (!userId) return json({ code: 'signed_out', message: 'Sign in to hear the storyteller.' }, 401);
    const user = { id: userId };
    const text = String(body.text ?? '').replace(/\s+/g, ' ').trim().slice(0, NARRATION_TEXT_MAX);
    if (!text) return json({ code: 'no_text', message: 'There is nothing to read.' }, 400);
    const admin = createClient(supabaseUrl, serviceKey);

    // The parent's own voice. Row-level rules only let the caller read their own profile.
    if (body.profileId) {
      const elevenKey = Deno.env.get('ELEVENLABS_API_KEY');
      if (!elevenKey) return json({ code: 'voice_off', message: 'Your own voice is not switched on yet.' }, 503);
      const { data: profile } = await userClient
        .from('voice_profiles')
        .select('id, clone_provider_id, status')
        .eq('id', String(body.profileId))
        .eq('owner_user_id', user.id)
        .maybeSingle();
      if (!profile?.clone_provider_id || profile.status === 'revoked') {
        return json({ code: 'voice_not_ready', message: 'Your voice is not ready yet.' }, 409);
      }
      const over = await takeAllowance(admin, user.id, 'narration');
      if (over) return json(over, 429);
      const res = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${profile.clone_provider_id}?output_format=mp3_44100_128`,
        {
          method: 'POST',
          headers: { 'xi-api-key': elevenKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
          body: JSON.stringify({
            text,
            model_id: 'eleven_multilingual_v2',
            voice_settings: { stability: 0.55, similarity_boost: 0.8, style: 0.15 },
          }),
        },
      );
      if (!res.ok) {
        console.error('own voice', res.status, (await res.text()).slice(0, 300));
        await returnAllowance(admin, user.id, 'narration');
        return json({ code: 'voice_failed', message: 'Your voice could not read this page.' }, 502);
      }
      return sound(await res.arrayBuffer());
    }

    const openaiKey = Deno.env.get('OPENAI_API_KEY');
    const geminiKey = Deno.env.get('GEMINI_API_KEY');
    const asPcm = body.format === 'pcm';
    if (!openaiKey && !(geminiKey && asPcm)) {
      return json({ code: 'voice_off', message: 'The storyteller is not switched on yet.' }, 503);
    }
    const over = await takeAllowance(admin, user.id, 'narration');
    if (over) return json(over, 429);

    const storyteller = getStoryVoice(body.voice);
    if (asPcm && geminiKey) {
      const page = await geminiPage(geminiKey, text, storyteller.gemini);
      if (page) return page;
      if (!openaiKey) {
        await returnAllowance(admin, user.id, 'narration');
        return json({ code: 'voice_failed', message: 'The storyteller could not read this page.' }, 502);
      }
    }

    const res = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: { Authorization: `Bearer ${openaiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: SPEECH_MODEL,
        voice: storyteller.voice,
        input: text,
        // Older speech models take no reading directions.
        ...(SPEECH_MODEL.startsWith('gpt-') ? { instructions: NARRATION_STYLE } : {}),
        response_format: asPcm ? 'pcm' : 'mp3',
      }),
    });
    if (!res.ok) {
      console.error('storyteller', res.status, (await res.text()).slice(0, 300));
      await returnAllowance(admin, user.id, 'narration');
      return json({ code: 'voice_failed', message: 'The storyteller could not read this page.' }, 502);
    }
    if (asPcm && res.body) {
      // Passed on as it is made: nothing is held back until the page is finished.
      return new Response(res.body, { headers: PCM_HEADERS });
    }
    return sound(await res.arrayBuffer());
  } catch (e) {
    console.error('narrate-story-page', e);
    return json({ code: 'voice_failed', message: 'The storyteller could not read this page.' }, 500);
  }
});
