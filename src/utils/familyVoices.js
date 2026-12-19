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
