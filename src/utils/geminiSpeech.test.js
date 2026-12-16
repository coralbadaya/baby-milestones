import { describe, expect, it } from 'vitest';
import { base64Bytes, geminiSoundPieces, geminiSpeechBody } from './geminiSpeech.js';
import { getStoryVoice, NARRATION_STYLE, STORY_VOICES } from './storyPrompt.js';

const b64 = (...values) => btoa(String.fromCharCode(...values));
const event = (object) => `data: ${JSON.stringify(object)}\n\n`;
const audio = (...values) => event({ event_type: 'step.delta', delta: { type: 'audio', mime_type: 'audio/l16', data: b64(...values) } });

/** A stream that hands over the given text in pieces of the given size, as a network would. */
const stream = (text, size = 7) => new ReadableStream({
  start(controller) {
    const bytes = new TextEncoder().encode(text);
    for (let i = 0; i < bytes.length; i += size) controller.enqueue(bytes.slice(i, i + size));
    controller.close();
  },
});

const collect = async (body) => {
  const out = [];
  for await (const piece of geminiSoundPieces(body)) out.push([...piece]);
  return out;
};

describe('geminiSpeechBody', () => {
  it('asks for one voice, streamed, with the reading directions beside the words', () => {
    const body = geminiSpeechBody({ text: 'Goodnight, moon.', voice: 'Sulafat', style: NARRATION_STYLE });
    expect(body).toMatchObject({
      model: 'gemini-3.8-flash-tts',
      stream: true,
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice: 'Sulafat' }] },
    });
    const [content] = body.input[0].content;
    expect(content.text).toBe('Goodnight, moon.');
    expect(content.annotations).toEqual([{ type: 'speech_metadata', style: NARRATION_STYLE }]);
    expect(geminiSpeechBody({ text: 'x', voice: 'Kore', model: 'gemini-3.8-flash-lite-tts' }).model).toBe('gemini-3.8-flash-lite-tts');
  });

  it('every storyteller has a Gemini voice', () => {
    expect(STORY_VOICES.map((v) => v.gemini)).toEqual(['Sulafat', 'Vindemiatrix', 'Achernar', 'Enceladus']);
    expect(getStoryVoice('nope').gemini).toBe('Sulafat');
  });
});

describe('geminiSoundPieces', () => {
  it('unwraps the sound from the events, however the network splits them', async () => {
    const text = [
      event({ event_type: 'interaction.created' }),
      event({ event_type: 'step.start' }),
      audio(1, 2, 3, 4),
      audio(5, 6),
      event({ event_type: 'step.stop' }),
      event({ event_type: 'interaction.completed' }),
      'data: [DONE]\n\n',
    ].join('');
    for (const size of [1, 5, 64, 10000]) {
      expect((await collect(stream(text, size))).flat()).toEqual([1, 2, 3, 4, 5, 6]);
    }
  });

  it('keeps every piece an even number of bytes, carrying an odd byte to the next', async () => {
    const pieces = await collect(stream(audio(1, 2, 3) + audio(4, 5, 6) + audio(7, 8)));
    expect(pieces).toEqual([[1, 2], [3, 4, 5, 6], [7, 8]]);
  });

  it('reads Windows line endings and a last event with no blank line after it', async () => {
    const text = `data: ${JSON.stringify({ event_type: 'step.delta', delta: { type: 'audio', data: b64(9, 9) } })}`;
    expect(await collect(stream(audio(1, 2).replace(/\n/g, '\r\n') + text))).toEqual([[1, 2], [9, 9]]);
  });

  it('fails when Gemini reports an error, or sends no sound at all', async () => {
    await expect(collect(stream(event({ error: { code: 429, message: 'Resource exhausted' } })))).rejects.toThrow(/Resource exhausted/);
    await expect(collect(stream(event({ event_type: 'interaction.completed' })))).rejects.toThrow(/no sound/);
  });

  it('decodes base64 without Buffer', () => {
    expect([...base64Bytes(b64(0, 255, 128))]).toEqual([0, 255, 128]);
  });
});
