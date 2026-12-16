import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./edgeCall.js', () => {
  class EdgeError extends Error {
    constructor(code, message) { super(message || code); this.code = code; }
  }
  return { callEdge: vi.fn(), EdgeError };
});

const { callEdge } = await import('./edgeCall.js');
const { pageAudio, storyAudioFile } = await import('./storyAudio.js');

const sound = (text) => new Blob([`sound of ${text}`], { type: 'audio/mpeg' });
const later = (value, ms = 5) => new Promise((resolve) => { setTimeout(() => resolve(value), ms); });
const warm = { kind: 'studio', id: 'warm' };

describe('pageAudio', () => {
  beforeEach(() => {
    callEdge.mockReset();
  });

  it('asks the server once when the same page is wanted twice at the same moment', async () => {
    callEdge.mockImplementation((name, body) => later(sound(body.text)));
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

  it('asks again for another voice or another page', async () => {
    callEdge.mockImplementation((name, body) => later(sound(body.text)));
    await pageAudio({ text: 'One page.', voice: warm });
    await pageAudio({ text: 'One page.', voice: { kind: 'studio', id: 'calm' } });
    await pageAudio({ text: 'Another page.', voice: warm });
    await pageAudio({ text: 'One page.', voice: { kind: 'own', profileId: 'p1' } });
    expect(callEdge).toHaveBeenCalledTimes(4);
    expect(callEdge.mock.calls[3][1]).toMatchObject({ profileId: 'p1' });
    expect(callEdge.mock.calls[0][1]).toMatchObject({ voice: 'warm', languageCode: 'en' });
  });

  it('does not keep a failure: the next ask tries again', async () => {
    callEdge.mockRejectedValueOnce(Object.assign(new Error('daily'), { code: 'daily_limit' }));
    await expect(pageAudio({ text: 'Fails first.', voice: warm })).rejects.toMatchObject({ code: 'daily_limit' });
    callEdge.mockResolvedValueOnce(sound('Fails first.'));
    await expect(pageAudio({ text: 'Fails first.', voice: warm })).resolves.toBeInstanceOf(Blob);
    expect(callEdge).toHaveBeenCalledTimes(2);
  });

  it('turns away an answer that is not sound', async () => {
    callEdge.mockResolvedValueOnce(new Blob(['{"oops":1}'], { type: 'application/json' }));
    await expect(pageAudio({ text: 'Not sound.', voice: warm })).rejects.toMatchObject({ code: 'voice_failed' });
  });
});

describe('storyAudioFile', () => {
  it('joins the pages in order, asking only for pages not yet heard', async () => {
    callEdge.mockReset();
    callEdge.mockImplementation((name, body) => later(sound(body.text)));
    await pageAudio({ text: 'File page one.', voice: warm });
    const seen = [];
    const file = await storyAudioFile({ texts: ['File page one.', 'File page two.'], voice: warm, onProgress: (done, total) => seen.push(`${done}/${total}`) });
    expect(callEdge).toHaveBeenCalledTimes(2);
    expect(await file.text()).toBe('sound of File page one.sound of File page two.');
    expect(file.type).toBe('audio/mpeg');
    expect(seen).toEqual(['1/2', '2/2']);
  });
});
