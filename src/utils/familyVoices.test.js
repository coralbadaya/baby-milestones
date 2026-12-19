import { describe, expect, it } from 'vitest';
import { familyMessages, familyVoiceMessage, inviteGroups } from './familyVoices.js';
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

describe('familyMessages', () => {
  it('shows every family recording, newest first, with where it stands', () => {
    const profiles = [
      { id: 'u', role: 'grandparent', status: 'pending', display_name: 'Usha', sample_storage_path: null },
      { id: 'n', role: 'grandparent', status: 'pending', display_name: 'Nani', language: 'hi', sample_storage_path: 'invites/t/n.webm', consent_signed_at: '2026-12-19T10:00:00Z' },
      { id: 'd', role: 'grandparent', status: 'active', display_name: 'Dadi', sample_storage_path: 'invites/t/d.webm', clone_provider_id: 'v', consent_signed_at: '2026-12-18T10:00:00Z' },
      { id: 'a', role: 'grandparent', status: 'active', display_name: 'Aaji', sample_storage_path: 'invites/t/a.webm', consent_signed_at: '2026-12-17T10:00:00Z' },
      { id: 'r', role: 'grandparent', status: 'revoked', display_name: 'Gone', sample_storage_path: 'x' },
    ];
    const blessings = [{ id: 'b1', transcript: 'Sleep well', created_at: '2026-12-01T00:00:00Z', voice_profiles: { display_name: 'Nana' } }];
    const list = familyMessages(profiles, blessings);
    expect(list.map((m) => [m.name, m.state])).toEqual([
      ['Nani', 'new'], ['Dadi', 'reads'], ['Aaji', 'approved'], ['Nana', null],
    ]);
    expect(list[0]).toMatchObject({ profileId: 'n', language: 'hi', storagePath: 'invites/t/n.webm' });
    expect(list[3].text).toBe('Sleep well');
    expect(familyMessages(null, null)).toEqual([]);
  });
});
