import { describe, expect, it } from 'vitest';
import { fallbackNotice, pickDeviceVoice, voiceKey } from './storyAudio.js';
import { edgeErrorCode } from './edgeCall.js';

const v = (name, lang, extra = {}) => ({ name, lang, ...extra });

describe('pickDeviceVoice', () => {
  it('prefers a natural voice in the right language', () => {
    const voices = [v('Fred', 'en-US'), v('Samantha', 'en-US'), v('Microsoft Aria Online (Natural)', 'en-US'), v('Amélie', 'fr-FR')];
    expect(pickDeviceVoice(voices, 'en').name).toBe('Microsoft Aria Online (Natural)');
  });

  it('never picks a novelty voice', () => {
    const voices = [v('Zarvox', 'en-US', { default: true }), v('Bubbles', 'en-US'), v('Daniel', 'en-GB')];
    expect(pickDeviceVoice(voices, 'en').name).toBe('Daniel');
    expect(pickDeviceVoice([v('Zarvox', 'en-US')], 'en')).toBeNull();
  });

  it('prefers the exact region, then the phone default', () => {
    expect(pickDeviceVoice([v('A', 'en-GB'), v('B', 'en-US')], 'en').name).toBe('B');
    expect(pickDeviceVoice([v('A', 'en-AU'), v('B', 'en-GB', { default: true })], 'en').name).toBe('B');
  });

  it('reads Hindi with a Hindi voice, or none', () => {
    expect(pickDeviceVoice([v('Samantha', 'en-US'), v('Lekha', 'hi_IN')], 'hi').name).toBe('Lekha');
    expect(pickDeviceVoice([v('Samantha', 'en-US')], 'hi')).toBeNull();
    expect(pickDeviceVoice([], 'en')).toBeNull();
  });
});

describe('voiceKey', () => {
  it('tells storytellers and own voices apart', () => {
    expect(voiceKey({ kind: 'studio', id: 'calm' })).toBe('st:calm');
    expect(voiceKey({ kind: 'own', profileId: 'p1' })).toBe('own:p1');
    expect(voiceKey(null)).toBe('st:warm');
  });
});

describe('fallbackNotice', () => {
  it('says why the phone is reading instead', () => {
    expect(fallbackNotice('signed_out')).toMatch(/Sign in/);
    expect(fallbackNotice('offline')).toMatch(/offline/);
    expect(fallbackNotice('daily_limit', { kind: 'own' })).toMatch(/as much as it can for today/);
    expect(fallbackNotice('voice_not_ready', { kind: 'own' })).toMatch(/not ready/);
    expect(fallbackNotice('off', { kind: 'own' })).toMatch(/Your voice could not read/);
    expect(fallbackNotice('off', { kind: 'studio' })).toMatch(/storyteller could not read/);
  });
});

describe('edgeErrorCode', () => {
  it('reads a missing function or a missing key as "off"', () => {
    expect(edgeErrorCode(404, { code: 'NOT_FOUND' })).toBe('off');
    expect(edgeErrorCode(503, { code: 'voice_off' })).toBe('off');
    expect(edgeErrorCode(503, { code: 'writer_off' })).toBe('off');
  });

  it('keeps a function\'s own reasons', () => {
    expect(edgeErrorCode(401, {})).toBe('signed_out');
    expect(edgeErrorCode(409, { code: 'voice_not_ready' })).toBe('voice_not_ready');
    expect(edgeErrorCode(429, { code: 'daily_limit' })).toBe('daily_limit');
    expect(edgeErrorCode(404, { code: 'not_found' })).toBe('not_found');
    expect(edgeErrorCode(500, {})).toBe('failed');
  });
});
