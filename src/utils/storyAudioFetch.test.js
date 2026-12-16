import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./edgeCall.js', () => {
  class EdgeError extends Error {
    constructor(code, message) { super(message || code); this.code = code; }
  }
  return { callEdge: vi.fn(), EdgeError };
});

const { callEdge } = await import('./edgeCall.js');
const { createPcmPlayer, fetchAhead, joinAudio, pageAudio, pcmToFloats, storyAudioFile, wavBlob } = await import('./storyAudio.js');

const later = (value, ms = 5) => new Promise((resolve) => { setTimeout(() => resolve(value), ms); });
const warm = { kind: 'studio', id: 'warm' };
const bytes = (...values) => new Uint8Array(values);

/** An MP3 answer, as a parent's own voice arrives. */
const mp3 = (text) => new Response(new Blob([`sound of ${text}`], { type: 'audio/mpeg' }), { headers: { 'Content-Type': 'audio/mpeg' } });

/** Raw sound arriving in pieces, as a storyteller's does. */
const pcm = (pieces) => new Response(new ReadableStream({
  async start(controller) {
    for (const piece of pieces) {
      await later(null, 2);
      controller.enqueue(piece);
    }
    controller.close();
  },
}), { headers: { 'Content-Type': 'audio/pcm;rate=24000;channels=1' } });

const samples = async (blob) => [...new Uint8Array(await blob.slice(44).arrayBuffer())];

describe('fetchAhead', () => {
  beforeEach(() => {
    callEdge.mockReset();
  });

  it('fetches a page before it is wanted, so asking for it later costs no trip', async () => {
    callEdge.mockResolvedValueOnce(pcm([bytes(1, 2), bytes(3, 4)]));
    expect(await fetchAhead({ text: 'Ahead of the tap.', voice: warm })).toBe(true);
    const heard = vi.fn();
    const page = await pageAudio({ text: 'Ahead of the tap.', voice: warm, onPcm: heard });
    expect(await samples(page)).toEqual([1, 2, 3, 4]);
    expect(heard).not.toHaveBeenCalled();
    expect(await fetchAhead({ text: 'Ahead of the tap.', voice: warm })).toBe(true);
    expect(callEdge).toHaveBeenCalledTimes(1);
  });

  it('lets a tap that comes while the page is on its way hear what has arrived, then the rest', async () => {
    let send;
    let close;
    callEdge.mockResolvedValueOnce(new Response(new ReadableStream({
      start(controller) {
        send = (piece) => controller.enqueue(piece);
        close = () => controller.close();
      },
    }), { headers: { 'Content-Type': 'audio/pcm;rate=24000;channels=1' } }));
    const ahead = fetchAhead({ text: 'Tapped mid-way.', voice: warm });
    await later(null, 5);
    send(bytes(1, 2));
    send(bytes(3));
    await later(null, 5);

    const heard = [];
    const wanted = pageAudio({ text: 'Tapped mid-way.', voice: warm, onPcm: (piece) => heard.push([...piece]) });
    await later(null, 5);
    // What had already arrived is played at once, not after the page is finished.
    expect(heard).toEqual([[1, 2], [3]]);
    send(bytes(4, 5));
    await later(null, 5);
    expect(heard).toEqual([[1, 2], [3], [4, 5]]);
    close();
    expect(await samples(await wanted)).toEqual([1, 2, 3, 4, 5]);
    expect(await ahead).toBe(true);
    expect(callEdge).toHaveBeenCalledTimes(1);
  });

  it('does not try twice in a visit for a page that could not be made, but a tap still asks', async () => {
    callEdge.mockRejectedValueOnce(Object.assign(new Error('daily'), { code: 'daily_limit' }));
    expect(await fetchAhead({ text: 'Over the limit.', voice: warm })).toBe(false);
    expect(await fetchAhead({ text: 'Over the limit.', voice: warm })).toBe(false);
    expect(callEdge).toHaveBeenCalledTimes(1);
    callEdge.mockResolvedValueOnce(pcm([bytes(9, 9)]));
    await expect(pageAudio({ text: 'Over the limit.', voice: warm })).resolves.toBeInstanceOf(Blob);
    expect(callEdge).toHaveBeenCalledTimes(2);
  });

  it('fetches nothing where the phone has asked to save data, or with no words', async () => {
    expect(await fetchAhead({ text: '', voice: warm })).toBe(false);
    vi.stubGlobal('navigator', { connection: { saveData: true } });
    try {
      expect(await fetchAhead({ text: 'Saving data.', voice: warm })).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(callEdge).not.toHaveBeenCalled();
  });
});

describe('pageAudio', () => {
  beforeEach(() => {
    callEdge.mockReset();
  });

  it('asks the server once when the same page is wanted twice at the same moment', async () => {
    callEdge.mockImplementation((name, body) => later(mp3(body.text)));
    const [a, b] = await Promise.all([
      pageAudio({ text: 'Twice at once.', voice: warm }),
      pageAudio({ text: 'Twice at once.', voice: warm }),
    ]);
    expect(callEdge).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
    // And never again in this visit.
    await pageAudio({ text: 'Twice at once.', voice: warm });
    expect(callEdge).toHaveBeenCalledTimes(1);
  });

  it('asks again for another voice or another page, and asks for raw sound', async () => {
    callEdge.mockImplementation((name, body) => later(mp3(body.text)));
    await pageAudio({ text: 'One page.', voice: warm });
    await pageAudio({ text: 'One page.', voice: { kind: 'studio', id: 'calm' } });
    await pageAudio({ text: 'Another page.', voice: warm });
    await pageAudio({ text: 'One page.', voice: { kind: 'own', profileId: 'p1' } });
    expect(callEdge).toHaveBeenCalledTimes(4);
    expect(callEdge.mock.calls[3][1]).toMatchObject({ profileId: 'p1' });
    expect(callEdge.mock.calls[0][1]).toMatchObject({ voice: 'warm', languageCode: 'en', format: 'pcm' });
    expect(callEdge.mock.calls[0][2]).toEqual({ as: 'response' });
  });

  it('does not keep a failure: the next ask tries again', async () => {
    callEdge.mockRejectedValueOnce(Object.assign(new Error('daily'), { code: 'daily_limit' }));
    await expect(pageAudio({ text: 'Fails first.', voice: warm })).rejects.toMatchObject({ code: 'daily_limit' });
    callEdge.mockResolvedValueOnce(mp3('Fails first.'));
    await expect(pageAudio({ text: 'Fails first.', voice: warm })).resolves.toBeInstanceOf(Blob);
    expect(callEdge).toHaveBeenCalledTimes(2);
  });

  it('turns away an answer that is not sound', async () => {
    callEdge.mockResolvedValueOnce(new Response('{"oops":1}', { headers: { 'Content-Type': 'application/json' } }));
    await expect(pageAudio({ text: 'Not sound.', voice: warm })).rejects.toMatchObject({ code: 'voice_failed' });
    callEdge.mockResolvedValueOnce(pcm([]));
    await expect(pageAudio({ text: 'Raw but empty.', voice: warm })).rejects.toMatchObject({ code: 'voice_failed' });
  });

  it('hands raw sound on piece by piece as it arrives, and keeps the page as a WAV', async () => {
    callEdge.mockResolvedValueOnce(pcm([bytes(1, 2, 3), bytes(4), bytes(5, 6)]));
    const heard = [];
    const page = await pageAudio({ text: 'In pieces.', voice: warm, onPcm: (piece) => heard.push([...piece]) });
    expect(heard).toEqual([[1, 2, 3], [4], [5, 6]]);
    expect(page.type).toBe('audio/wav');
    expect(await samples(page)).toEqual([1, 2, 3, 4, 5, 6]);
    // Kept: wanted again, it is not asked for and not played in pieces.
    const again = vi.fn();
    expect(await pageAudio({ text: 'In pieces.', voice: warm, onPcm: again })).toBe(page);
    expect(again).not.toHaveBeenCalled();
    expect(callEdge).toHaveBeenCalledTimes(1);
  });

  it('keeps the page even when playing a piece goes wrong', async () => {
    callEdge.mockResolvedValueOnce(pcm([bytes(7, 8), bytes(9, 10)]));
    const page = await pageAudio({ text: 'Player breaks.', voice: warm, onPcm: () => { throw new Error('no speaker'); } });
    expect(await samples(page)).toEqual([7, 8, 9, 10]);
  });

  it('a second ask while raw sound is arriving waits for the whole page', async () => {
    callEdge.mockResolvedValueOnce(pcm([bytes(1, 1), bytes(2, 2)]));
    const first = pageAudio({ text: 'Shared.', voice: warm, onPcm: () => {} });
    const second = pageAudio({ text: 'Shared.', voice: warm, onPcm: vi.fn() });
    expect(await second).toBe(await first);
    expect(callEdge).toHaveBeenCalledTimes(1);
  });
});

describe('wavBlob and joinAudio', () => {
  it('labels raw sound as 24 kHz, 16-bit, one channel', async () => {
    const wav = wavBlob([bytes(1, 0, 2, 0)]);
    const head = new DataView(await wav.slice(0, 44).arrayBuffer());
    const word = (at) => String.fromCharCode(head.getUint8(at), head.getUint8(at + 1), head.getUint8(at + 2), head.getUint8(at + 3));
    expect([word(0), word(8), word(12), word(36)]).toEqual(['RIFF', 'WAVE', 'fmt ', 'data']);
    expect(head.getUint32(4, true)).toBe(40);
    expect(head.getUint16(20, true)).toBe(1);
    expect(head.getUint16(22, true)).toBe(1);
    expect(head.getUint32(24, true)).toBe(24000);
    expect(head.getUint32(28, true)).toBe(48000);
    expect(head.getUint16(34, true)).toBe(16);
    expect(head.getUint32(40, true)).toBe(4);
    expect(wav.type).toBe('audio/wav');
  });

  it('joins WAV pages into one WAV with one label', async () => {
    const joined = joinAudio([wavBlob([bytes(1, 2)]), wavBlob([bytes(3, 4, 5, 6)])]);
    expect(joined.type).toBe('audio/wav');
    expect(joined.size).toBe(44 + 6);
    expect(await samples(joined)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(new DataView(await joined.slice(0, 44).arrayBuffer()).getUint32(40, true)).toBe(6);
  });

  it('joins MP3 pages end to end', async () => {
    const joined = joinAudio([new Blob(['a'], { type: 'audio/mpeg' }), new Blob(['b'], { type: 'audio/mpeg' })]);
    expect(joined.type).toBe('audio/mpeg');
    expect(await joined.text()).toBe('ab');
  });
});

describe('storyAudioFile', () => {
  it('joins the pages in order, asking only for pages not yet heard', async () => {
    callEdge.mockReset();
    callEdge.mockImplementation((name, body) => later(pcm([new TextEncoder().encode(body.text.padEnd(16, '.'))])));
    await pageAudio({ text: 'File page one.', voice: warm });
    const seen = [];
    const file = await storyAudioFile({ texts: ['File page one.', 'File page two.'], voice: warm, onProgress: (done, total) => seen.push(`${done}/${total}`) });
    expect(callEdge).toHaveBeenCalledTimes(2);
    expect(file.type).toBe('audio/wav');
    expect(await file.slice(44).text()).toBe('File page one...File page two...');
    expect(seen).toEqual(['1/2', '2/2']);
  });
});

describe('pcmToFloats', () => {
  it('reads little-endian 16-bit samples, and leaves half a sample for later', () => {
    const floats = pcmToFloats(bytes(0, 0, 0, 64, 0, 128, 255, 127, 9));
    expect([...floats].map((n) => Number(n.toFixed(4)))).toEqual([0, 0.5, -1, 1]);
  });
});

describe('createPcmPlayer', () => {
  /** An audio engine that records what it was asked to play and lets the test end pieces. */
  function fakeEngine() {
    const engine = {
      currentTime: 10,
      state: 'running',
      destination: {},
      started: [],
      suspend: vi.fn(() => Promise.resolve()),
      resume: vi.fn(() => Promise.resolve()),
      createBuffer: (channels, length, rate) => ({ duration: length / rate, length, getChannelData: () => ({ set: () => {} }) }),
      createBufferSource: () => {
        const piece = { connect: () => {}, stop: vi.fn(), start: (when) => engine.started.push({ when, piece }), onended: null, buffer: null };
        return piece;
      },
    };
    return engine;
  }
  const sound = (seconds) => new Uint8Array(Math.round(24000 * 2 * seconds));

  it('starts after a little sound, then joins each piece to the end of the last', () => {
    const engine = fakeEngine();
    const player = createPcmPlayer(() => engine);
    expect(player.unlock()).toBe(true);
    player.begin();
    player.feed(sound(0.05));
    expect(engine.started).toHaveLength(0);
    player.feed(sound(0.1));
    expect(engine.started).toHaveLength(1);
    expect(engine.started[0].when).toBeCloseTo(10.02, 5);
    player.feed(sound(0.1));
    expect(engine.started).toHaveLength(1);
    player.feed(sound(0.2));
    expect(engine.started).toHaveLength(2);
    expect(engine.started[1].when).toBeCloseTo(10.02 + 0.15, 5);
  });

  it('says it is done only when the last piece has played', () => {
    const engine = fakeEngine();
    const player = createPcmPlayer(() => engine);
    player.unlock();
    player.begin();
    player.feed(sound(0.2));
    player.feed(sound(0.01));
    const done = vi.fn();
    player.end(done);
    // The short tail is played too.
    expect(engine.started).toHaveLength(2);
    expect(done).not.toHaveBeenCalled();
    engine.started[0].piece.onended();
    expect(done).not.toHaveBeenCalled();
    engine.started[1].piece.onended();
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('is done at once when nothing was ever played', () => {
    const player = createPcmPlayer(() => fakeEngine());
    player.unlock();
    player.begin();
    const done = vi.fn();
    player.end(done);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('stop silences every piece and never says done', () => {
    const engine = fakeEngine();
    const player = createPcmPlayer(() => engine);
    player.unlock();
    player.begin();
    player.feed(sound(0.3));
    const done = vi.fn();
    player.end(done);
    player.stop();
    expect(engine.started[0].piece.stop).toHaveBeenCalled();
    expect(engine.started[0].piece.onended).toBeNull();
    expect(done).not.toHaveBeenCalled();
    // And takes no more sound for that page.
    player.feed(sound(0.3));
    expect(engine.started).toHaveLength(1);
  });

  it('pause and resume hold and release the engine; a sleeping engine is woken in a tap', () => {
    const engine = fakeEngine();
    engine.state = 'suspended';
    const player = createPcmPlayer(() => engine);
    player.unlock();
    expect(engine.resume).toHaveBeenCalledTimes(1);
    player.pause();
    expect(engine.suspend).toHaveBeenCalledTimes(1);
    player.resume();
    expect(engine.resume).toHaveBeenCalledTimes(2);
  });

  it('without an audio engine it plays nothing and is done at once', () => {
    const player = createPcmPlayer(() => null);
    expect(player.unlock()).toBe(false);
    player.begin();
    player.feed(sound(0.3));
    const done = vi.fn();
    player.end(done);
    expect(done).toHaveBeenCalledTimes(1);
  });
});
