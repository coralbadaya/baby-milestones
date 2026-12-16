/**
 * Asking Gemini to read a story page aloud, and reading its answer.
 *
 * Import-free, so the narration function (Deno) and the tests (Node) share
 * it. Gemini's Interactions API streams server-sent events; each
 * `step.delta` of type `audio` carries a piece of raw sound (24 kHz, 16-bit,
 * one channel, little-endian) as base64. That is the same raw sound the
 * browser already plays as it arrives, so the function only has to unwrap it.
 */

export const GEMINI_SPEECH_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
export const GEMINI_SPEECH_MODEL = 'gemini-3.8-flash-tts';

/**
 * The request body for one page.
 *
 * @param {{ text: string, voice: string, style?: string, model?: string }} input
 */
export function geminiSpeechBody({ text, voice, style, model = GEMINI_SPEECH_MODEL }) {
  return {
    model,
    input: [{
      type: 'user_input',
      content: [{
        type: 'text',
        // Read word for word: the directions go beside the words, never in them.
        text,
        ...(style ? { annotations: [{ type: 'speech_metadata', style }] } : {}),
      }],
    }],
    response_format: { type: 'audio' },
    generation_config: { speech_config: [{ voice }] },
    stream: true,
  };
}

/** Base64 to bytes, without Buffer (not in Deno) or a library. */
export function base64Bytes(text) {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * Reads Gemini's stream of events and yields each piece of sound as bytes.
 * Throws when Gemini reports an error before any sound has come.
 *
 * @param {ReadableStream<Uint8Array>} body
 * @returns {AsyncGenerator<Uint8Array>}
 */
export async function* geminiSoundPieces(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let held = '';
  let heard = false;
  // A piece of 16-bit sound must be an even number of bytes; an odd byte waits for the next piece.
  let spare = null;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      held += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = held.split('\n');
      held = done ? '' : lines.pop();
      for (const raw of lines) {
        const line = raw.replace(/\r$/, '');
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') continue;
        let event;
        try {
          event = JSON.parse(data);
        } catch {
          continue;
        }
        if (event?.error && !heard) {
          throw new Error(`gemini: ${String(event.error.message || event.error.code || 'error').slice(0, 200)}`);
        }
        const delta = event?.delta;
        if (event?.event_type !== 'step.delta' || delta?.type !== 'audio' || !delta.data) continue;
        let bytes = base64Bytes(delta.data);
        if (spare) {
          const joined = new Uint8Array(spare.length + bytes.length);
          joined.set(spare);
          joined.set(bytes, spare.length);
          bytes = joined;
          spare = null;
        }
        if (bytes.length % 2) {
          spare = bytes.slice(-1);
          bytes = bytes.slice(0, -1);
        }
        if (!bytes.length) continue;
        heard = true;
        yield bytes;
      }
      if (done) break;
    }
  } finally {
    reader.releaseLock?.();
  }
  if (!heard) throw new Error('gemini: no sound came back');
}
