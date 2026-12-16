import { callEdge, EdgeError } from './edgeCall.js';

/**
 * Reading a story aloud, a page at a time.
 *
 * A signed-in parent hears a storyteller voice, or their own, made on the
 * server one page at a time and kept in this browser, so playing the story
 * again is instant and costs nothing. Everyone else, and anyone the server
 * cannot answer, hears the phone's own voice: the best one it has.
 *
 * A storyteller's sound arrives raw (24 kHz, 16-bit, one channel) while it
 * is still being made, and is played as it arrives: the parent hears the
 * first words in about a second, not after the whole page has come down.
 * The finished page is kept as a WAV file. A parent's own voice still
 * arrives whole, as an MP3.
 */

// v3: the storytellers moved to Gemini voices, so pages kept in the old voices are let go.
const CACHE_NAME = 'yt-story-audio-v3';
const OLD_CACHES = ['yt-story-audio-v1', 'yt-story-audio-v2'];
const GAP_MS = 650;
const PCM_RATE = 24000;
// How much sound to have in hand before starting, and before each further piece:
// little enough to start at once, enough that pieces join without a click.
const FIRST_BYTES = PCM_RATE * 2 * 0.12;
const BLOCK_BYTES = PCM_RATE * 2 * 0.25;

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
// Pages being fetched right now: a second ask for the same page waits for the first,
// and can hear what has arrived so far. Each is `{ asking, parts, hearers }`.
const inflight = new Map();
// Pages that could not be fetched ahead in this visit: asked for again only on a tap.
const gaveUp = new Set();

let tidied = false;

/** This browser's shelf of story sound, or null where there is none (private windows, old phones). */
async function openStore() {
  try {
    if (!tidied) {
      tidied = true;
      // Sound kept by an earlier version of the app is in a format no longer asked for.
      OLD_CACHES.forEach((name) => globalThis.caches?.delete(name).catch(() => {}));
    }
    return (await globalThis.caches?.open(CACHE_NAME)) || null;
  } catch {
    return null;
  }
}

/**
 * Raw sound as a WAV file: the same samples with a 44-byte label in front,
 * so any player can open it.
 *
 * @param {Array<Uint8Array|Blob>} parts 16-bit little-endian samples, one channel
 */
export function wavBlob(parts, rate = PCM_RATE) {
  const size = parts.reduce((sum, part) => sum + (part.byteLength ?? part.size ?? 0), 0);
  const even = size - (size % 2);
  const head = new DataView(new ArrayBuffer(44));
  const word = (at, text) => { for (let i = 0; i < text.length; i += 1) head.setUint8(at + i, text.charCodeAt(i)); };
  word(0, 'RIFF');
  head.setUint32(4, 36 + even, true);
  word(8, 'WAVE');
  word(12, 'fmt ');
  head.setUint32(16, 16, true);
  head.setUint16(20, 1, true);
  head.setUint16(22, 1, true);
  head.setUint32(24, rate, true);
  head.setUint32(28, rate * 2, true);
  head.setUint16(32, 2, true);
  head.setUint16(34, 16, true);
  word(36, 'data');
  head.setUint32(40, even, true);
  return new Blob([head.buffer, ...parts], { type: 'audio/wav' });
}

/** Several pages as one sound file: WAV pages become one WAV, MP3 pages one MP3. */
export function joinAudio(pages) {
  if (pages.length && pages.every((page) => page.type === 'audio/wav')) {
    return wavBlob(pages.map((page) => page.slice(44)));
  }
  return new Blob(pages, { type: 'audio/mpeg' });
}

let warmedAt = 0;

/**
 * Wake the storyteller before the first tap, so the tap does not wait for
 * it. Costs nothing and reads nothing. At most once every two minutes.
 */
export function warmNarration(now = Date.now()) {
  if (now - warmedAt < 120000) return;
  warmedAt = now;
  callEdge('narrate-story-page', { warm: true }, { as: 'response' }).catch(() => {});
}

async function cacheUrl(voice, text) {
  return `${globalThis.location?.origin || 'https://yarntrails.com'}/__story-audio/${await digest(`${voiceKey(voice)}|${text}`)}.mp3`;
}

/**
 * The sound of one page in one voice. Asked of the server once, then kept:
 * asking again while the first answer is on its way waits for that answer
 * (a page is often fetched ahead, then wanted for real a moment later).
 * Throws an `EdgeError` when the server cannot make it.
 *
 * `onPcm` is called with each piece of raw sound as it arrives, when the
 * page has to be made (not when it is already kept, and not for a voice that
 * arrives whole). The caller can play those pieces at once; the finished
 * page comes back either way. A caller who joins a page already on its way
 * is first given the pieces that have arrived, then the rest as they come.
 *
 * @param {{ text: string, voice: object, language?: string, onPcm?: (bytes: Uint8Array) => void }} input
 * @returns {Promise<Blob>} a WAV or an MP3
 */
export async function pageAudio({ text, voice, language = 'en', onPcm }) {
  const url = await cacheUrl(voice, text);
  if (memory.has(url)) return memory.get(url);
  const coming = inflight.get(url);
  if (coming) {
    if (onPcm) {
      const hear = (piece) => {
        try {
          onPcm(piece);
        } catch {
          /* playing is the caller's business: the page is still kept */
        }
      };
      coming.parts.forEach(hear);
      coming.hearers.add(hear);
    }
    return coming.asking;
  }

  const entry = { asking: null, parts: [], hearers: new Set() };
  if (onPcm) {
    entry.hearers.add((piece) => {
      try {
        onPcm(piece);
      } catch {
        /* playing is the caller's business: the page is still kept */
      }
    });
  }
  entry.asking = (async () => {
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

    const res = await callEdge(
      'narrate-story-page',
      {
        text,
        languageCode: language,
        format: 'pcm',
        ...(voice?.kind === 'own' ? { profileId: voice.profileId } : { voice: voice?.id }),
      },
      { as: 'response' },
    );
    const type = res.headers?.get('content-type') || '';
    let sound;
    if (/audio\/pcm/i.test(type)) {
      const { parts } = entry;
      const reader = res.body?.getReader?.();
      if (reader) {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value?.byteLength) continue;
          parts.push(value);
          entry.hearers.forEach((hear) => hear(value));
        }
      } else {
        parts.push(new Uint8Array(await res.arrayBuffer()));
      }
      sound = wavBlob(parts);
      if (sound.size <= 44) throw new EdgeError('voice_failed', 'No sound came back.');
    } else {
      const blob = await res.blob();
      if (!blob?.size || /json|text/.test(blob.type)) throw new EdgeError('voice_failed', 'No sound came back.');
      sound = blob.type === 'audio/mpeg' ? blob : new Blob([blob], { type: 'audio/mpeg' });
    }
    memory.set(url, sound);
    try {
      await store?.put(url, new Response(sound, { headers: { 'Content-Type': sound.type } }));
    } catch {
      /* storage can be full or blocked: the story still plays */
    }
    return sound;
  })();

  inflight.set(url, entry);
  try {
    return await entry.asking;
  } finally {
    inflight.delete(url);
  }
}

/**
 * Fetch a page before anyone has asked to hear it, so a tap on Listen has
 * nothing to wait for: the storyteller takes about two seconds to say its
 * first word, however fast the rest of the trip is. The page is made once and
 * kept, like any other, and counts as one of the day's pages. Not done where
 * the phone has asked to save data, and not tried twice in a visit for a
 * page that could not be made.
 *
 * @param {{ text: string, voice: object, language?: string }} input
 * @returns {Promise<boolean>} whether the page is now in hand
 */
export async function fetchAhead({ text, voice, language = 'en' }) {
  if (!text || globalThis.navigator?.connection?.saveData) return false;
  const url = await cacheUrl(voice, text);
  if (memory.has(url)) return true;
  if (gaveUp.has(url)) return false;
  try {
    await pageAudio({ text, voice, language });
    return true;
  } catch {
    gaveUp.add(url);
    return false;
  }
}

/** The whole story as one sound file, for keeping or sending. */
export async function storyAudioFile({ texts, voice, language = 'en', onProgress }) {
  const parts = [];
  for (let i = 0; i < texts.length; i += 1) {
    parts.push(await pageAudio({ text: texts[i], voice, language }));
    onProgress?.(i + 1, texts.length);
  }
  return joinAudio(parts);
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

/** 16-bit little-endian samples as the numbers a browser plays (-1 to 1). */
export function pcmToFloats(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength - (bytes.byteLength % 2));
  const floats = new Float32Array(view.byteLength / 2);
  for (let i = 0; i < floats.length; i += 1) floats[i] = view.getInt16(i * 2, true) / 32768;
  return floats;
}

/**
 * Plays raw sound piece by piece as it arrives, each piece set to start the
 * instant the one before it ends. `make` gives the audio engine (one per
 * page view; phones only let a tap start it, hence `unlock`).
 */
export function createPcmPlayer(make = () => {
  const Engine = globalThis.AudioContext || globalThis.webkitAudioContext;
  return Engine ? new Engine() : null;
}) {
  let ctx = null;
  let nextAt = 0;
  let waiting = [];
  let waitingBytes = 0;
  let started = false;
  let finished = false;
  let whenDone = null;
  const playing = new Set();

  const done = () => {
    if (!finished || playing.size || !whenDone) return;
    const call = whenDone;
    whenDone = null;
    call();
  };

  const flush = (all) => {
    if (!ctx || !waitingBytes) return;
    if (!all && waitingBytes < (started ? BLOCK_BYTES : FIRST_BYTES)) return;
    const joined = new Uint8Array(waitingBytes);
    let at = 0;
    for (const part of waiting) {
      joined.set(part, at);
      at += part.byteLength;
    }
    // A sample cut in half by the network waits for its other half.
    const odd = joined.byteLength % 2;
    waiting = odd ? [joined.slice(joined.byteLength - 1)] : [];
    waitingBytes = odd;
    const floats = pcmToFloats(odd ? joined.subarray(0, joined.byteLength - 1) : joined);
    if (!floats.length) return;
    const buffer = ctx.createBuffer(1, floats.length, PCM_RATE);
    buffer.getChannelData(0).set(floats);
    const piece = ctx.createBufferSource();
    piece.buffer = buffer;
    piece.connect(ctx.destination);
    const when = Math.max(ctx.currentTime + 0.02, nextAt);
    piece.start(when);
    nextAt = when + buffer.duration;
    started = true;
    playing.add(piece);
    piece.onended = () => {
      playing.delete(piece);
      done();
    };
  };

  return {
    /** Whether this browser can play sound this way at all. */
    get able() {
      return Boolean(ctx || globalThis.AudioContext || globalThis.webkitAudioContext);
    },

    /** Call inside a tap: start, or wake, the audio engine. */
    unlock() {
      try {
        if (!ctx) ctx = make();
        if (ctx?.state === 'suspended') ctx.resume().catch(() => {});
      } catch {
        ctx = null;
      }
      return Boolean(ctx);
    },

    /** A new page: forget the last one. */
    begin() {
      this.stop();
      finished = false;
    },

    feed(bytes) {
      if (!ctx || finished) return;
      waiting.push(bytes);
      waitingBytes += bytes.byteLength;
      flush(false);
    },

    /** No more sound is coming: `call` runs when the last of it has played. */
    end(call) {
      flush(true);
      finished = true;
      whenDone = call;
      done();
    },

    pause() {
      ctx?.suspend().catch(() => {});
    },

    resume() {
      ctx?.resume().catch(() => {});
    },

    stop() {
      whenDone = null;
      for (const piece of playing) {
        piece.onended = null;
        try {
          piece.stop();
        } catch {
          /* already ended */
        }
      }
      playing.clear();
      waiting = [];
      waitingBytes = 0;
      started = false;
      finished = true;
      nextAt = 0;
    },
  };
}

// Half a second of silence. Played inside the tap, it lets the real sound
// start later, after it has been fetched (phones block sound that no tap
// started); looping under sound played piece by piece, it keeps an iPhone
// playing aloud when its ring switch is set to silent.
let silenceUrl = '';
function silence() {
  if (!silenceUrl) silenceUrl = URL.createObjectURL(wavBlob([new Uint8Array(PCM_RATE)]));
  return silenceUrl;
}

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
  // How the page now playing is being played: 'pieces' as it arrives, or a whole 'file'.
  let mode = 'file';
  // True while a page played in pieces still has sound to come or to play.
  let live = false;
  const pcm = createPcmPlayer();

  const set = (patch) => {
    state = { ...state, ...patch };
    onState?.(state);
  };

  const quiet = () => {
    clearTimeout(timer);
    pcm.stop();
    live = false;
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
      if (mode === 'pieces') audio?.pause();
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
    const source = voice.kind === 'own' ? 'own' : 'studio';
    const ahead = () => {
      // Have the next page ready before this one ends.
      if (texts[page + 1]) pageAudio({ text: texts[page + 1], voice, language }).catch(() => {});
    };
    try {
      // A page asked for is paid for: it is never cancelled, only ignored if no longer wanted.
      let pieces = false;
      const blob = await pageAudio({
        text: texts[page],
        voice,
        language,
        // A page that has to be made is played as it arrives.
        onPcm: pcm.able ? (bytes) => {
          if (mine !== run) return;
          if (!pieces) {
            if (!pcm.unlock()) return;
            pieces = true;
            mode = 'pieces';
            live = true;
            pcm.begin();
            set({ status: 'playing', page, source, notice: null });
            ahead();
          }
          pcm.feed(bytes);
        } : undefined,
      });
      if (mine !== run) return;
      if (pieces) {
        pcm.end(() => {
          if (mine !== run) return;
          live = false;
          after(page, mine);
        });
        return;
      }
      mode = 'file';
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(blob);
      audio.loop = false;
      audio.onended = () => after(page, mine);
      audio.onerror = () => { if (mine === run) set({ status: 'idle', notice: 'That page could not be played.' }); };
      audio.src = objectUrl;
      await audio.play();
      if (mine !== run) return;
      set({ status: 'playing', page, source, notice: null });
      ahead();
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
        // Unlock sound while the tap is still fresh: both ways of playing it.
        audio.loop = true;
        audio.src = silence();
        audio.play().catch(() => {});
        pcm.unlock();
      }
      start(Math.max(0, Math.min(page, texts.length - 1)), run);
    },

    pause() {
      if (state.status !== 'playing' && state.status !== 'loading') return;
      // The looping silence under a page played in pieces is not a page.
      const midPage = state.source !== 'device' && audio && !audio.loop && !audio.ended && audio.currentTime > 0 && state.status === 'playing';
      clearTimeout(timer);
      if (live && state.status === 'playing') {
        // The rest of the page keeps arriving and is ready when reading carries on.
        pcm.pause();
        audio?.pause();
      } else if (midPage) {
        audio.pause();
      } else {
        quiet();
        run += 1;
      }
      set({ status: 'paused' });
    },

    resume() {
      if (state.status !== 'paused') return;
      if (live) {
        pcm.resume();
        audio.play().catch(() => {});
        set({ status: 'playing' });
        return;
      }
      if (state.source !== 'device' && !useDevice && audio?.src && !audio.loop && audio.paused && audio.currentTime > 0 && !audio.ended) {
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
