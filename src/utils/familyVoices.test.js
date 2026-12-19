import { describe, expect, it } from 'vitest';
import { familyVoiceMessage, inviteGroups } from './familyVoices.js';
import { beginRecording, isRecording, onRecordingChange } from './recordingHold.js';

describe('inviteGroups', () => {
  it('puts each invited person where their voice is', () => {
    const groups = inviteGroups([
      { id: 'a', role: 'grandparent', status: 'pending', sample_storage_path: null, display_name: 'Usha' },
      { id: 'b', role: 'grandparent', status: 'pending', sample_storage_path: 'invites/t/b.webm', display_name: 'Nani' },
      { id: 'c', role: 'grandparent', status: 'active', sample_storage_path: 'invites/t/c.webm' },
      { id: 'd', role: 'grandparent', status: 'revoked' },
      { id: 'e', role: 'parent', status: 'pending' },
    ]);
    expect(groups.waiting.map((p) => p.id)).toEqual(['a']);
    expect(groups.toHear.map((p) => p.id)).toEqual(['b']);
    expect(groups.approved.map((p) => p.id)).toEqual(['c']);
  });
});

describe('familyVoiceMessage', () => {
  it('speaks about the family member, not to the parent', () => {
    expect(familyVoiceMessage('Your recording is saved. Reading in your own voice is not switched on yet.', 'Nani'))
      .toBe('The recording is saved. Reading in family voices is not switched on yet.');
    expect(familyVoiceMessage('Your voice could not be made from that recording. Try again somewhere quiet.', 'Nani'))
      .toBe('Nani’s voice could not be made from that recording. Try again somewhere quiet.');
  });
});

describe('recordingHold', () => {
  it('holds while any recorder records, and releases once', () => {
    const seen = [];
    const off = onRecordingChange((on) => seen.push(on));
    const a = beginRecording();
    const b = beginRecording();
    expect(isRecording()).toBe(true);
    a();
    a();
    expect(isRecording()).toBe(true);
    b();
    expect(isRecording()).toBe(false);
    off();
    expect(seen).toEqual([true, true, true, false]);
  });
});
