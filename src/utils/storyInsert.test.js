import { describe, expect, it } from 'vitest';
import { buildStoryInsert, insertStoryRow } from './storyInsert';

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

  it('records the month the story is for, so the book can show which months have one', () => {
    const base = { userId: 'user-1', story: { title: 'Month 6', pages: [] } };
    expect(buildStoryInsert({ ...base, storyMonth: 6 }).story_month).toBe(6);
    expect(buildStoryInsert({ ...base, storyMonth: '12' }).story_month).toBe(12);
  });

  it('leaves the month out when there is none, so older databases still accept the row', () => {
    const base = { userId: 'user-1', story: { title: 'A story', pages: [] } };
    for (const none of [undefined, null, '', 0, 13, 'six']) {
      expect('story_month' in buildStoryInsert({ ...base, storyMonth: none }), String(none)).toBe(false);
    }
  });
});

describe('insertStoryRow', () => {
  const row = { user_id: 'user-1', title: 'Month 6', pages: [], story_month: 6 };

  it('saves the story with its month when the database has the column', async () => {
    const seen = [];
    const result = await insertStoryRow(async (r) => { seen.push(r); return { data: { id: 's1', ...r }, error: null }; }, row);
    expect(seen).toEqual([row]);
    expect(result).toMatchObject({ error: null, monthMissing: false });
    expect(result.data.story_month).toBe(6);
  });

  it('saves it without the month on a database that does not have the column yet', async () => {
    for (const error of [
      { code: 'PGRST204', message: "Could not find the 'story_month' column of 'baby_stories' in the schema cache" },
      { code: '42703', message: 'column "story_month" of relation "baby_stories" does not exist' },
    ]) {
      const seen = [];
      const result = await insertStoryRow(async (r) => {
        seen.push(r);
        return 'story_month' in r ? { data: null, error } : { data: { id: 's1', ...r }, error: null };
      }, row);
      expect(seen).toHaveLength(2);
      expect('story_month' in seen[1]).toBe(false);
      expect(seen[1]).toMatchObject({ user_id: 'user-1', title: 'Month 6' });
      expect(result).toMatchObject({ error: null, monthMissing: true });
      expect(result.data.id).toBe('s1');
    }
  });

  it('does not try again for any other failure', async () => {
    let calls = 0;
    const error = { code: '42501', message: 'new row violates row-level security policy' };
    const result = await insertStoryRow(async () => { calls += 1; return { data: null, error }; }, row);
    expect(calls).toBe(1);
    expect(result).toMatchObject({ error, monthMissing: false });
  });

  it('a row with no month is saved once, whatever happens', async () => {
    let calls = 0;
    const plain = { user_id: 'user-1', title: 'A story', pages: [] };
    const error = { code: 'PGRST204', message: "Could not find the 'story_month' column" };
    const result = await insertStoryRow(async () => { calls += 1; return { data: null, error }; }, plain);
    expect(calls).toBe(1);
    expect(result.monthMissing).toBe(false);
    expect(result.error).toBe(error);
  });
});
