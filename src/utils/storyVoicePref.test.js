import { describe, expect, it } from 'vitest';
import { readStoryVoice, storyReadMinutes, storyVoiceLabel, storyVoicePhrase, usableStoryVoice, writeStoryVoice } from './storyVoicePref.js';

function fakeStorage(start = {}) {
  const data = { ...start };
  return {
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = String(value); },
  };
}

describe('the voice a parent picked', () => {
  it('starts as the warm storyteller', () => {
    expect(readStoryVoice(fakeStorage())).toEqual({ kind: 'studio', id: 'warm' });
    expect(readStoryVoice(fakeStorage({ yarntrailsStoryVoice: '{oops' }))).toEqual({ kind: 'studio', id: 'warm' });
    expect(readStoryVoice(fakeStorage({ yarntrailsStoryVoice: '{"kind":"studio","id":"robot"}' }))).toEqual({ kind: 'studio', id: 'warm' });
  });

  it('is remembered', () => {
    const storage = fakeStorage();
    writeStoryVoice({ kind: 'studio', id: 'deep' }, storage);
    expect(readStoryVoice(storage)).toEqual({ kind: 'studio', id: 'deep' });
    writeStoryVoice({ kind: 'own', profileId: 'p1' }, storage);
    expect(readStoryVoice(storage)).toEqual({ kind: 'own', profileId: 'p1' });
  });

  it('their own voice reads only once it is ready', () => {
    const own = { kind: 'own', profileId: 'p1' };
    expect(usableStoryVoice(own, [{ id: 'p1', clone_provider_id: 'v', status: 'active' }])).toBe(own);
    expect(usableStoryVoice(own, [{ id: 'p1', clone_provider_id: null }])).toEqual({ kind: 'studio', id: 'warm' });
    expect(usableStoryVoice(own, [{ id: 'p1', clone_provider_id: 'v', status: 'revoked' }])).toEqual({ kind: 'studio', id: 'warm' });
    expect(usableStoryVoice(own, [])).toEqual({ kind: 'studio', id: 'warm' });
    expect(usableStoryVoice({ kind: 'studio', id: 'calm' }, [])).toEqual({ kind: 'studio', id: 'calm' });
  });

  it('has a short name', () => {
    expect(storyVoiceLabel({ kind: 'own', profileId: 'p1' })).toBe('Your voice');
    expect(storyVoiceLabel({ kind: 'studio', id: 'storybook' })).toBe('Storybook');
    expect(storyVoiceLabel(null)).toBe('Warm');
    const nani = { id: 'g1', role: 'grandparent', display_name: 'Nani' };
    expect(storyVoiceLabel({ kind: 'own', profileId: 'g1' }, [nani])).toBe('Nani');
    expect(storyVoiceLabel({ kind: 'own', profileId: 'p1' }, [nani])).toBe('Your voice');
  });

  it('says who reads in a sentence', () => {
    expect(storyVoicePhrase('Your voice')).toBe('your own voice');
    expect(storyVoicePhrase('Warm')).toBe('the Warm storyteller');
    expect(storyVoicePhrase('Nani')).toBe('Nani’s voice');
  });
});

describe('storyReadMinutes', () => {
  it('is at least a minute, and grows with the words', () => {
    expect(storyReadMinutes([{ text: 'Short.' }])).toBe(1);
    expect(storyReadMinutes([{ text: Array(240).fill('word').join(' ') }])).toBe(2);
    expect(storyReadMinutes([{ text: '今晚小宝贝发现每一道闪光里都藏着一首摇篮曲' }])).toBe(1);
    expect(storyReadMinutes([])).toBe(1);
  });
});
