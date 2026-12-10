import { useBabyProfiles } from './useBabyProfiles';
import { useBabyIdentity } from './useBabyIdentity';
import { letterBirthdayLine } from '../utils/bookReminders';
import { letterUnlockDate, letterUnlockLabel } from '../utils/familyLetter';

/**
 * The one sealed letter a child has: what it is called, when it opens, and
 * how to seal, change or delete it. Family and Special pages both use this,
 * so the letter is written in one way wherever it is opened.
 */
export function useFamilyLetter(birthDate) {
  const { babyName, babyProfileId } = useBabyIdentity();
  const { capsules, createTimeCapsule, updateTimeCapsule, deleteTimeCapsule } = useBabyProfiles();
  const existing = capsules.find((capsule) => capsule.baby_profile_id === babyProfileId) || null;

  return {
    heading: letterBirthdayLine(babyName, birthDate),
    opens: letterUnlockLabel(birthDate),
    existing,
    canSeal: Boolean(babyProfileId),
    seal: (text) => createTimeCapsule({
      babyProfileId,
      contentText: text,
      unlockAt: letterUnlockDate(birthDate).toISOString(),
      sealedForPrint: true,
    }),
    update: (text) => updateTimeCapsule(existing.id, text),
    remove: () => deleteTimeCapsule(existing.id),
  };
}

export default useFamilyLetter;
