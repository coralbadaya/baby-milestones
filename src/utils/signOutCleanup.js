/**
 * What this browser keeps of a signed-in account, wiped when the parent signs out.
 *
 * While signed in, these keys are copies of the account (children, ticks,
 * vaccines, firsts, stories). Left behind, the signed-out page went on showing
 * the last child's name and birth date, and the next person on the device saw
 * them. Everything listed here is saved to the account and comes back on sign-in.
 *
 * Kept on purpose: device choices (cookie consent, install prompt, visit count,
 * shopping range, the Album journey and its music), `yarntrailsCloudMerged` (per user id) and
 * `yarntrailsPendingWrites` (changes not yet confirmed by the database; they
 * are re-sent for that child on the next sign-in).
 */
export const ACCOUNT_CACHE_KEYS = [
  'babyBirthDate',
  'babyName',
  'yarntrailsActiveChildId',
  'babyMilestoneChecks',
  'yarntrailsShoppingChecks',
  'babyVaccineScheduleType',
  'babyVaccineRecords',
  'babyCustomVaccines',
  'babyVaccineReminderDays',
  'yarntrailsFirstMoments',
  'yarntrailsStoryChoices',
  'yarntrailsStoryVoice',
  'coral_memories',
  'coral_saved_recipes',
  'coral_helpful_tips',
];

/** Set in sessionStorage by sign-out; the next page load clears again before the app reads anything. */
export const SIGNED_OUT_FLAG = 'yarntrailsSignedOut';

/** Remove the account's copy from this browser. */
export function clearAccountCache(storage = globalThis.localStorage) {
  if (!storage) return;
  for (const key of ACCOUNT_CACHE_KEYS) {
    try {
      storage.removeItem(key);
    } catch {
      /* private mode or storage blocked */
    }
  }
}

/**
 * Called once at start-up, before the app mounts. A page that was still open
 * while signing out may have written its copy back; this removes it again.
 */
export function finishSignOutCleanup(
  local = globalThis.localStorage,
  session = globalThis.sessionStorage,
) {
  try {
    if (session?.getItem(SIGNED_OUT_FLAG) !== '1') return false;
    session.removeItem(SIGNED_OUT_FLAG);
  } catch {
    return false;
  }
  clearAccountCache(local);
  return true;
}
