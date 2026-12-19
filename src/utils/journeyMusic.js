/**
 * The music under the Album journey: the Yarn Trails lullaby, looped softly.
 *
 * It is fetched only when the journey starts, and starts only from that tap
 * or key press, so the browser allows it. It drops to almost nothing while a
 * story is being read aloud (`duckJourneyMusic`), and Mute silences it; the
 * story's voice is never muted here.
 *
 * Volume goes through Web Audio where there is one, because a phone's Safari
 * ignores the volume of a plain audio element; there the music can still be
 * muted, but it cannot fade.
 */

import { isRecording, onRecordingChange } from './recordingHold';

const SRC = '/sounds/journey-lullaby.mp3';
const LEVEL = 0.18;
const DUCKED = 0.035;
const FADE_S = 1.2;

let audio = null;
let context = null;
let gain = null;
let playing = false;
let muted = false;
let ducked = false;
let stopTimer = null;

// Silent while a microphone records, so the lullaby is not in the recording.
const target = () => (muted || !playing || isRecording() ? 0 : ducked ? DUCKED : LEVEL);

function ensure() {
  if (audio || typeof Audio === 'undefined') return audio;
  audio = new Audio(SRC);
  audio.loop = true;
  audio.preload = 'auto';
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (Ctx) {
    try {
      context = new Ctx();
      gain = context.createGain();
      gain.gain.value = 0;
      context.createMediaElementSource(audio).connect(gain).connect(context.destination);
    } catch {
      context = null;
      gain = null;
    }
  }
  if (!gain) audio.volume = 0;
  return audio;
}

/** Glide to the level the music should be at now. */
function settle(seconds = FADE_S) {
  if (!audio) return;
  const level = target();
  // Muted outright while recording: a phone's Safari cannot fade, and even a
  // fade takes a moment the microphone would hear.
  audio.muted = muted || isRecording();
  if (gain && context) {
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(level, now + seconds);
  } else {
    audio.volume = level;
  }
}

/** Start the music. Call from a tap or key press. */
export function startJourneyMusic() {
  const el = ensure();
  if (!el) return;
  clearTimeout(stopTimer);
  playing = true;
  context?.resume?.().catch(() => {});
  el.play().then(() => settle()).catch(() => { playing = false; });
}

/** Fade the music out and stop it. */
export function stopJourneyMusic() {
  if (!audio || !playing) return;
  playing = false;
  settle(0.9);
  clearTimeout(stopTimer);
  stopTimer = setTimeout(() => audio?.pause(), 1000);
}

export function setJourneyMuted(next) {
  muted = Boolean(next);
  settle(0.3);
}

/** Lower the music while a story is read aloud; bring it back after. */
export function duckJourneyMusic(on) {
  if (ducked === Boolean(on)) return;
  ducked = Boolean(on);
  if (playing) settle(on ? 0.4 : FADE_S);
}

onRecordingChange((on) => settle(on ? 0 : FADE_S));

export function isJourneyMusicPlaying() {
  return playing;
}
