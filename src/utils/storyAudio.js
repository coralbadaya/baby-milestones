import { callEdge, EdgeError } from './edgeCall.js';

/**
 * Reading a story aloud, a page at a time.
 *
 * A signed-in parent hears a storyteller voice, or their own, made on the
 * server one page at a time and kept in this browser, so playing the story
 * again is instant and costs nothing. Everyone else, and anyone the server
 * cannot answer, hears the phone's own voice: the best one it has.
 */

const CACHE_NAME = 'yt-story-audio-v1';
const GAP_MS = 650;

const LOCALES = {
  en: 'en-US', hi: 'hi-IN', es: 'es-ES', ta: 'ta-IN', te: 'te-IN', bn: 'bn-IN',
  ar: 'ar-SA', zh: 'zh-CN', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE', ja: 'ja-JP',
};

/** A voice a parent picked: a storyteller, or their own. */
export const voiceKey = (voice) => (voice?.kind === 'own' ? `own:${voice.profileId}` : `st:${voice?.id || 'warm'}`);

async function digest(text) {
  try {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    let h = 5381;
    for (let i = 0; i < text.length; i += 1) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
    return `${h.toString(16)}-${text.length}`;
  }
}

const memory = new Map();
// Pages being fetched right now: a second ask for the same page waits for the first.
const inflight = new Map();

/** This browser's shelf of story sound, or null where there is none (private windows, old phones). */
async function openStore() {
  try {
    return (await globalThis.caches?.open(CACHE_NAME)) || null;
  } catch {
    return null;
  }
}

async function cacheUrl(voice, text) {
  return `${globalThis.location?.origin || 'https://yarntrails.com'}/__story-audio/${await digest(`${voiceKey(voice)}|${text}`)}.mp3`;
}

/**
 * The sound of one page in one voice. Asked of the server once, then kept:
 * asking again while the first answer is on its way waits for that answer
 * (a page is often fetched ahead, then wanted for real a moment later).
 * Throws an `EdgeError` when the server cannot make it.
 */
export async function pageAudio({ text, voice, language = 'en' }) {
  const url = await cacheUrl(voice, text);
  if (memory.has(url)) return memory.get(url);
  if (inflight.has(url)) return inflight.get(url);

  const asking = (async () => {
    // Sound already made for this page in this voice, from an earlier visit.
    const store = await openStore();
    try {
      const hit = await store?.match(url);
      const kept = hit ? await hit.blob() : null;
      if (kept?.size) {
        memory.set(url, kept);
        return kept;
      }
    } catch {
      /* an unreadable entry is made again */
    }

    const blob = await callEdge(
      'narrate-story-page',
      {
        text,
        languageCode: language,
        ...(voice?.kind === 'own' ? { profileId: voice.profileId } : { voice: voice?.id }),
      },
      { as: 'blob' },
    );
    if (!blob?.size || /json|text/.test(blob.type)) throw new EdgeError('voice_failed', 'No sound came back.');
    const mp3 = blob.type === 'audio/mpeg' ? blob : new Blob([blob], { type: 'audio/mpeg' });
    memory.set(url, mp3);
    try {
      await store?.put(url, new Response(mp3, { headers: { 'Content-Type': 'audio/mpeg' } }));
    } catch {
      /* storage can be full or blocked: the story still plays */
    }
    return mp3;
  })();

  inflight.set(url, asking);
  try {
    return await asking;
  } finally {
    inflight.delete(url);
  }
}

/** The whole story as one sound file, for keeping or sending. */
export async function storyAudioFile({ texts, voice, language = 'en', onProgress }) {
  const parts = [];
  for (let i = 0; i < texts.length; i += 1) {
    parts.push(await pageAudio({ text: texts[i], voice, language }));
    onProgress?.(i + 1, texts.length);
  }
  return new Blob(parts, { type: 'audio/mpeg' });
}

/* Voices a phone ships for fun, not for reading to a baby. */
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|pipe organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|princess|bruce|agnes|vicki|victoria)\b/i;
const NATURAL = /(natural|neural|premium|enhanced|siri|online)/i;
const SOFT = /^(samantha|ava|allison|susan|karen|moira|tessa|serena|kate|fiona|lekha|veena|rishi|google uk english female|google us english|google हिन्दी|microsoft aria|microsoft jenny|microsoft sonia|microsoft libby|microsoft swara|microsoft neerja)/i;

/**
 * The best voice this phone has for a language: a natural one if there is
 * one, never a novelty voice. Null when the phone has none for the language.
 *
 * @param {Array<{ name: string, lang: string, default?: boolean, localService?: boolean }>} voices
 */
export function pickDeviceVoice(voices, language = 'en') {
  const locale = (LOCALES[language] || LOCALES.en).toLowerCase();
  const prefix = locale.slice(0, 2);
  const lang = (voice) => String(voice?.lang || '').toLowerCase().replace('_', '-');
  const usable = (voices || []).filter((voice) => lang(voice).startsWith(prefix) && !NOVELTY.test(voice.name || ''));
  if (!usable.length) return null;
  const score = (voice) => (
    (NATURAL.test(voice.name) ? 6 : 0)
    + (SOFT.test(voice.name) ? 4 : 0)
    + (lang(voice) === locale ? 2 : 0)
    + (voice.default ? 1 : 0)
  );
  return usable.map((voice, index) => ({ voice, index, points: score(voice) }))
    .sort((a, b) => b.points - a.points || a.index - b.index)[0].voice;
}

export function deviceCanRead() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
}

/** What a parent is told when the picked voice cannot read and the phone's does instead. */
export function fallbackNotice(code, voice) {
  if (code === 'signed_out') return 'Sign in to hear the storyteller. This is your phone’s own voice.';
  if (code === 'offline') return 'You seem to be offline. This is your phone’s own voice.';
  if (code === 'voice_not_ready') return 'Your voice is not ready yet. This is your phone’s own voice.';
  if (code === 'daily_limit') return 'The storyteller has read as much as it can for today. This is your phone’s own voice.';
  if (voice?.kind === 'own') return 'Your voice could not read just now. This is your phone’s own voice.';
  return 'The storyteller could not read just now. This is your phone’s own voice.';
}

// A moment of silence: playing it inside the tap lets the real sound start
// later, after it has been fetched (phones block sound that no tap started).
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';

/**
 * A player for one story. `onState` hears every change:
 * `{ status: 'idle'|'loading'|'playing'|'paused'|'ended', page, source, notice }`
 * where `source` is 'studio', 'own' or 'device' once something has played.
 */
export function createStoryPlayer(onState) {
  let texts = [];
  let language = 'en';
  let voice = { kind: 'studio', id: 'warm' };
  let state = { status: 'idle', page: 0, source: null, notice: null };
  let run = 0;
  let timer = 0;
  let audio = null;
  let objectUrl = '';
  let useDevice = false;

  const set = (patch) => {
    state = { ...state, ...patch };
    onState?.(state);
  };

  const quiet = () => {
    clearTimeout(timer);
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
    }
    if (deviceCanRead()) window.speechSynthesis.cancel();
  };

  const after = (page, mine) => {
    if (mine !== run) return;
    if (page + 1 >= texts.length) {
      set({ status: 'ended' });
      return;
    }
    // Turn the page, breathe, read on.
    set({ page: page + 1 });
    timer = setTimeout(() => { if (mine === run) start(page + 1, mine); }, GAP_MS);
  };

  const speak = (page, mine) => {
    if (!deviceCanRead()) {
      set({ status: 'idle', notice: 'This phone cannot read aloud.' });
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new window.SpeechSynthesisUtterance(texts[page]);
    const picked = pickDeviceVoice(synth.getVoices(), language);
    if (picked) utterance.voice = picked;
    utterance.lang = picked?.lang || LOCALES[language] || LOCALES.en;
    utterance.rate = 0.88;
    utterance.pitch = 1.04;
    utterance.onend = () => after(page, mine);
    utterance.onerror = (event) => {
      if (mine !== run || event.error === 'interrupted' || event.error === 'canceled') return;
      set({ status: 'idle', notice: 'This phone could not read aloud.' });
    };
    set({ status: 'playing', page, source: 'device' });
    synth.speak(utterance);
  };

  async function start(page, mine) {
    if (!texts[page]) {
      set({ status: 'ended' });
      return;
    }
    if (useDevice) {
      speak(page, mine);
      return;
    }
    // Between pages the story is still being read: no spinner for a fetch already made.
    set({ status: state.status === 'playing' ? 'playing' : 'loading', page });
    try {
      // A page asked for is paid for: it is never cancelled, only ignored if no longer wanted.
      const blob = await pageAudio({ text: texts[page], voice, language });
      if (mine !== run) return;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(blob);
      audio.onended = () => after(page, mine);
      audio.onerror = () => { if (mine === run) set({ status: 'idle', notice: 'That page could not be played.' }); };
      audio.src = objectUrl;
      await audio.play();
      if (mine !== run) return;
      set({ status: 'playing', page, source: voice.kind === 'own' ? 'own' : 'studio', notice: null });
      // Have the next page ready before this one ends.
      if (texts[page + 1]) pageAudio({ text: texts[page + 1], voice, language }).catch(() => {});
    } catch (error) {
      if (mine !== run) return;
      // The picked voice cannot read: the phone's own voice reads instead, and says so.
      useDevice = true;
      set({ notice: fallbackNotice(error?.code, voice) });
      speak(page, mine);
    }
  }

  return {
    get state() { return state; },

    setStory(next, nextLanguage = 'en') {
      quiet();
      run += 1;
      texts = (next || []).filter(Boolean);
      language = nextLanguage;
      set({ status: 'idle', page: 0 });
    },

    setVoice(next) {
      if (voiceKey(next) === voiceKey(voice)) return;
      quiet();
      run += 1;
      voice = next;
      useDevice = false;
      set({ status: 'idle', notice: null });
    },

    /** Call from a tap. */
    play(page = state.status === 'ended' ? 0 : state.page) {
      quiet();
      run += 1;
      if (!useDevice) {
        if (!audio) audio = new Audio();
        // Unlock sound while the tap is still fresh.
        audio.src = SILENCE;
        audio.play().catch(() => {});
      }
      start(Math.max(0, Math.min(page, texts.length - 1)), run);
    },

    pause() {
      if (state.status !== 'playing' && state.status !== 'loading') return;
      const midPage = state.source !== 'device' && audio && !audio.ended && audio.currentTime > 0 && state.status === 'playing';
      clearTimeout(timer);
      if (midPage) {
        audio.pause();
      } else {
        quiet();
        run += 1;
      }
      set({ status: 'paused' });
    },

    resume() {
      if (state.status !== 'paused') return;
      if (state.source !== 'device' && !useDevice && audio?.src && audio.paused && audio.currentTime > 0 && !audio.ended) {
        audio.play().then(() => set({ status: 'playing' })).catch(() => this.play(state.page));
        return;
      }
      this.play(state.page);
    },

    /** Go to a page: keeps reading if it was reading. */
    seek(page) {
      const next = Math.max(0, Math.min(page, texts.length - 1));
      if (state.status === 'playing' || state.status === 'loading') this.play(next);
      else {
        quiet();
        run += 1;
        set({ status: 'idle', page: next });
      }
    },

    stop() {
      quiet();
      run += 1;
      set({ status: 'idle' });
    },

    destroy() {
      quiet();
      run += 1;
      onState = null;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      audio = null;
    },
  };
}
