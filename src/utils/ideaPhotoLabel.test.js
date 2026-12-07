import { describe, expect, it } from 'vitest';
import { ideaPhotoLabel } from './ideaPhotoLabel';

describe('ideaPhotoLabel', () => {
  it('uses the album count, and the minimum only when there are not enough', () => {
    expect(ideaPhotoLabel({ albumCount: 1, min: 8 })).toBe('1 photo in the album. Needs 8.');
    expect(ideaPhotoLabel({ albumCount: 6, min: 4 })).toBe('6 photos in the album');
    expect(ideaPhotoLabel({ albumCount: 0, min: 8 })).toBe('Add photos to start');
    expect(ideaPhotoLabel({ creationType: 'text-based', albumCount: 6, min: 8 })).toBe('No photos needed');
    expect(ideaPhotoLabel({ creationType: 'milestone-based', albumCount: 0 })).toBe('Add milestones');
  });
});
