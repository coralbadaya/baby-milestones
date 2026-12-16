/**
 * Where the visitor is on the journey, kept in this browser.
 *
 * `yarntrailsJourney`: { status, stop }
 *   status  'on' while walking it, 'done' once home, 'left' if they stepped off
 *   stop    the stop they were last on (1 to 7)
 * Nothing stored means the journey has not been offered yet.
 *
 * `yarntrailsJourneyMute`: '1' when the music is off.
 */
export const JOURNEY_KEY = 'yarntrailsJourney';
export const JOURNEY_MUTE_KEY = 'yarntrailsJourneyMute';

const STATUSES = ['on', 'done', 'left'];

/** @returns {{ status: 'new'|'on'|'done'|'left', stop: number }} */
export function readJourney(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(JOURNEY_KEY) || 'null');
    if (saved && STATUSES.includes(saved.status)) {
      const stop = Number.isInteger(saved.stop) ? saved.stop : 0;
      return { status: saved.status, stop };
    }
  } catch {
    // A broken entry is the same as none.
  }
  return { status: 'new', stop: 0 };
}

export function writeJourney(state, storage = globalThis.localStorage) {
  try {
    storage?.setItem(JOURNEY_KEY, JSON.stringify({ status: state.status, stop: state.stop }));
  } catch {
    // A private window may not keep it; the journey still works for this visit.
  }
}

export function readMuted(storage = globalThis.localStorage) {
  try {
    return storage?.getItem(JOURNEY_MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeMuted(muted, storage = globalThis.localStorage) {
  try {
    if (muted) storage?.setItem(JOURNEY_MUTE_KEY, '1');
    else storage?.removeItem(JOURNEY_MUTE_KEY);
  } catch {
    // As above.
  }
}
