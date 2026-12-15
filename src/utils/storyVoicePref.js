import { DEFAULT_STORY_VOICE, STORY_VOICES } from './storyPrompt.js';

/**
 * The voice a parent picked to read stories aloud, remembered in this
 * browser: a storyteller (`{ kind: 'studio', id }`) or their own recorded
 * voice (`{ kind: 'own', profileId }`).
 */
export const STORY_VOICE_KEY = 'yarntrailsStoryVoice';

const fallback = () => ({ kind: 'studio', id: DEFAULT_STORY_VOICE });

export function readStoryVoice(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(STORY_VOICE_KEY) || 'null');
    if (saved?.kind === 'own' && typeof saved.profileId === 'string' && saved.profileId) {
      return { kind: 'own', profileId: saved.profileId };
    }
    if (saved?.kind === 'studio' && STORY_VOICES.some((voice) => voice.id === saved.id)) {
      return { kind: 'studio', id: saved.id };
    }
  } catch {
    /* storage blocked or not JSON */
  }
  return fallback();
}

export function writeStoryVoice(voice, storage = globalThis.localStorage) {
  try {
    storage?.setItem(STORY_VOICE_KEY, JSON.stringify(voice));
  } catch {
    /* storage can be full or blocked */
  }
}

/**
 * The voice to use right now. A parent's own voice only counts while its
 * profile exists and is ready; otherwise the storyteller reads.
 *
 * @param {{ kind: string, id?: string, profileId?: string }} voice
 * @param {Array<{ id: string, clone_provider_id?: string|null, status?: string }>} profiles
 */
export function usableStoryVoice(voice, profiles = []) {
  if (voice?.kind !== 'own') return voice?.kind === 'studio' ? voice : fallback();
  const ready = (profiles || []).some((profile) => (
    profile.id === voice.profileId && profile.clone_provider_id && profile.status !== 'revoked'
  ));
  return ready ? voice : fallback();
}

/** "Warm", "Your voice": the name shown on the button that opens the voice sheet. */
export function storyVoiceLabel(voice) {
  if (voice?.kind === 'own') return 'Your voice';
  return (STORY_VOICES.find((item) => item.id === voice?.id) || STORY_VOICES[0]).label;
}

/** About how long a story takes to read aloud at a bedtime pace: "1 min", "2 min". */
export function storyReadMinutes(pages = []) {
  const words = (pages || []).reduce((sum, page) => {
    const text = String(page?.text ?? '').trim();
    if (!text) return sum;
    // Scripts without spaces: count characters, about two to a word.
    const spaced = text.split(/\s+/).length;
    return sum + (spaced > 1 ? spaced : Math.ceil(text.length / 2));
  }, 0);
  return Math.max(1, Math.round(words / 110));
}
