/**
 * The letter a parent seals for their child's 18th birthday: when it opens,
 * and what the Family screen says about it. Pure, so the dates are tested.
 */

/** The day the letter opens: the 18th birthday. With no birth date, 18 years from `now`. */
export function letterUnlockDate(birthDate, now = new Date()) {
  const parsed = birthDate ? new Date(birthDate) : null;
  const from = parsed && !Number.isNaN(parsed.getTime()) ? parsed : now;
  const unlock = new Date(from);
  unlock.setFullYear(from.getFullYear() + 18);
  return unlock;
}

/** "5 February 2044", or just the year when the birth date is not known. */
export function letterUnlockLabel(birthDate, now = new Date()) {
  const unlock = letterUnlockDate(birthDate, now);
  const parsed = birthDate ? new Date(birthDate) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) return String(unlock.getFullYear());
  return unlock.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/**
 * The first seal writes a capsule. A later one changes that same capsule,
 * so a child never has two letters.
 */
export function letterSavePlan(existing, text, { babyProfileId, unlockAt } = {}) {
  const contentText = String(text || '');
  if (existing?.id) return { action: 'update', id: existing.id, contentText };
  return {
    action: 'seal',
    babyProfileId,
    contentText,
    unlockAt,
    sealedForPrint: true,
  };
}

/** Delete runs only after the parent confirms it. */
export function letterDeleteAllowed(confirmed) {
  return confirmed === true;
}

/** The first words of a sealed letter, for its card. Cut at a word, never mid-word. */
export function letterOpening(text, max = 90) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const at = cut.lastIndexOf(' ');
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[,;:.\s]+$/, '')}…`;
}

/**
 * Which one thing on Family is the main button: inviting someone while the
 * circle is empty, then the letter while it is unwritten, then nothing.
 * @returns {'invite' | 'letter' | null}
 */
export function familyMainAction({ people = 0, messages = 0, hasLetter = false } = {}) {
  if (people === 0 && messages === 0) return 'invite';
  if (!hasLetter) return 'letter';
  return null;
}

/**
 * The family circle, once each: everyone invited to record (whether or not
 * they have yet), then anyone else who left a message.
 */
export function familyPeople(blessings, profiles = []) {
  const people = [];
  const seen = new Set();
  const add = (id, rawName, waiting = false) => {
    const name = rawName?.trim();
    if (!name || seen.has(name)) return;
    seen.add(name);
    people.push(waiting ? { id, name, waiting } : { id, name });
  };
  for (const profile of profiles || []) {
    if (profile?.role !== 'grandparent' || profile.status === 'revoked') continue;
    add(profile.id, profile.display_name, !profile.sample_storage_path);
  }
  for (const blessing of blessings || []) {
    add(blessing.id, blessing?.voice_profiles?.display_name);
  }
  return people;
}
