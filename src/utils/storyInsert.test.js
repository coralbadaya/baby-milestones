import { describe, expect, it } from 'vitest';
import { buildStoryInsert } from './storyInsert';

describe('buildStoryInsert', () => {
  it('includes the signed-in user so the row can be saved', () => {
    const row = buildStoryInsert({
      userId: 'user-1',
      babyProfileId: 'child-1',
      story: { title: 'Month 6', pages: [{ text: 'Hello', type: 'opening' }], languageVariants: { en: {} } },
      language: 'hi',
      persona: 'gentle',
      artStyle: 'watercolor',
    });

    expect(row.user_id).toBe('user-1');
    expect(row.baby_profile_id).toBe('child-1');
    expect(row.language).toBe('hi');
    expect(row.pages).toHaveLength(1);
  });
});
