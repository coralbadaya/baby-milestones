/**
 * While a microphone is recording, the app makes no sound of its own: the
 * journey's lullaby, the tap sounds and any story being read aloud would
 * otherwise end up in the recording.
 *
 * A recorder calls `beginRecording()` when it starts and the function it
 * returns when it stops. Anything that plays sound checks `isRecording()`,
 * or listens with `onRecordingChange` to fall silent.
 */

let holds = 0;
const listeners = new Set();

function notify() {
  const on = holds > 0;
  listeners.forEach((listener) => {
    try {
      listener(on);
    } catch {
      /* one listener failing must not stop the rest */
    }
  });
}

/** Start a hold. Returns the release; calling it twice releases once. */
export function beginRecording() {
  holds += 1;
  notify();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds = Math.max(0, holds - 1);
    notify();
  };
}

export function isRecording() {
  return holds > 0;
}

/** Call `listener(on)` whenever recording starts or stops. Returns the unsubscribe. */
export function onRecordingChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
