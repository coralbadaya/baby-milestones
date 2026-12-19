/** Family members' voices: invited, recorded, approved. */

/** Where an invited person's voice is: no recording yet, one to hear, or approved. */
export function inviteGroups(profiles = []) {
  const family = (profiles || []).filter((p) => p.role === 'grandparent' && p.status !== 'revoked');
  return {
    waiting: family.filter((p) => p.status === 'pending' && !p.sample_storage_path),
    toHear: family.filter((p) => p.status === 'pending' && p.sample_storage_path),
    approved: family.filter((p) => p.status === 'active'),
  };
}

/** A voice-making message, said about the family member rather than to the parent. */
export function familyVoiceMessage(message = '', name = 'their') {
  const whose = name ? `${name}’s` : 'Their';
  return String(message)
    .replace(/Your recording/g, 'The recording')
    .replace(/your recording/g, 'the recording')
    .replace('Reading in your own voice is not switched on yet.', 'Reading in family voices is not switched on yet.')
    .replace('Read for at least 30 seconds.', 'Send them the link again and ask for at least 30 seconds.')
    .replace('Record your voice first.', 'They have not sent a recording yet.')
    .replace(/Your voice/g, `${whose} voice`)
    .replace(/your voice/g, `${whose} voice`);
}

/**
 * The voice messages to show on the Family page, newest first: every
 * recording an invited family member sent (kept on their voice profile), and
 * any older saved voice messages (`voice_blessings`).
 *
 * `state` is 'new' while the parent has not approved it, 'approved' once
 * they have, and 'reads' once a voice has been made from it.
 */
export function familyMessages(profiles = [], blessings = []) {
  const recorded = (profiles || [])
    .filter((p) => p?.role === 'grandparent' && p.status !== 'revoked' && p.sample_storage_path)
    .map((p) => ({
      id: `voice:${p.id}`,
      profileId: p.id,
      name: p.display_name?.trim() || 'Family',
      language: p.language || '',
      storagePath: p.sample_storage_path,
      text: '',
      at: p.consent_signed_at || p.created_at || '',
      state: p.status === 'active' ? (p.clone_provider_id ? 'reads' : 'approved') : 'new',
    }));
  const saved = (blessings || []).map((b) => ({
    id: `blessing:${b.id}`,
    profileId: b.profile_id || null,
    name: b.voice_profiles?.display_name?.trim() || 'Family',
    language: b.language || b.voice_profiles?.language || '',
    storagePath: b.storage_path || '',
    text: b.transcript || '',
    at: b.created_at || '',
    state: null,
  }));
  return [...recorded, ...saved].sort((a, b) => String(b.at).localeCompare(String(a.at)));
}
