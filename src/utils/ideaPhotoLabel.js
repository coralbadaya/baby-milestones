/**
 * One album count on every idea card. The suggested minimum is how many
 * the idea needs, never a stand-in for photos the parent already has.
 */
export function ideaPhotoLabel({ creationType, albumCount = 0, min } = {}) {
  if (creationType === 'text-based') return 'No photos needed';
  if (creationType === 'milestone-based') return 'Add milestones';
  const count = Number(albumCount) || 0;
  if (count <= 0) return 'Add photos to start';
  const have = `${count} ${count === 1 ? 'photo' : 'photos'} in the album`;
  if (min && count < min) return `${have}. Needs ${min}.`;
  return have;
}
