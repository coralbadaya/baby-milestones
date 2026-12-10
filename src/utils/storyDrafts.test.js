import { describe, expect, it } from 'vitest';
import { DEFAULT_MONTH_STORIES, defaultMonthStory } from '../data/defaultMonthStories';
import { BOOK_CHAPTERS } from '../data/bookChapters';
import {
  STORY_DRAFTS_KEY,
  cleanStory,
  clearStoryDrafts,
  readStoryDrafts,
  resolveMonthStory,
  writeStoryDraft,
} from './storyDrafts';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    has: (key) => data.has(key),
  };
}

describe('default month stories', () => {
  it('has a story for each of the twelve months, following its chapter', () => {
    expect(DEFAULT_MONTH_STORIES.map((s) => s.month)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    DEFAULT_MONTH_STORIES.forEach((story, i) => {
      expect(story.title).toBe(BOOK_CHAPTERS[i].title);
      expect(story.pages.length).toBeGreaterThanOrEqual(3);
      story.pages.forEach((page) => expect(page.text.trim()).not.toBe(''));
    });
  });

  it('puts the baby’s name in, and leaves no placeholder behind', () => {
    const story = defaultMonthStory(4, 'Aarav');
    const text = story.pages.map((p) => p.text).join(' ');
    expect(text).toContain('Aarav');
    expect(text).not.toContain('{name}');
    expect(story.story_month).toBe(4);
  });

  it('capitalises the stand-in name at the start of a sentence', () => {
    const text = defaultMonthStory(1).pages[1].text;
    expect(text.startsWith('Our little one')).toBe(true);
    // In the middle of a sentence it stays lower case.
    expect(defaultMonthStory(5).pages[1].text).toContain('So our little one,');
  });
});

describe('story drafts', () => {
  it('keeps one child’s edits apart from another’s', () => {
    const storage = memoryStorage();
    writeStoryDraft('kid-a', 3, { title: 'Mine', pages: [{ type: 'body', text: 'Hello' }] }, storage, 1);
    expect(readStoryDrafts('kid-a', storage)).toEqual([
      expect.objectContaining({ title: 'Mine', story_month: 3, draft: true }),
    ]);
    expect(readStoryDrafts('kid-b', storage)).toEqual([]);
  });

  it('drops empty pages and keeps a title', () => {
    expect(cleanStory({ title: '  ', pages: [{ text: ' ' }, { text: 'One' }] })).toEqual({
      title: 'A story',
      pages: [{ type: 'body', text: 'One' }],
    });
  });

  it('forgets drafts once saved, and removes the key when none are left', () => {
    const storage = memoryStorage();
    writeStoryDraft(null, 2, { title: 'A', pages: [{ text: 'x' }] }, storage);
    writeStoryDraft(null, 5, { title: 'B', pages: [{ text: 'y' }] }, storage);
    clearStoryDrafts(null, [2], storage);
    expect(readStoryDrafts(null, storage).map((d) => d.story_month)).toEqual([5]);
    clearStoryDrafts(null, null, storage);
    expect(storage.has(STORY_DRAFTS_KEY)).toBe(false);
  });

  it('ignores storage it cannot read', () => {
    const storage = memoryStorage();
    storage.setItem(STORY_DRAFTS_KEY, '{nope');
    expect(readStoryDrafts(null, storage)).toEqual([]);
  });
});

describe('resolveMonthStory', () => {
  const saved = { id: 's1', title: 'Saved', pages: [], story_month: 6 };
  const draft = { id: 'draft-6', title: 'Draft', pages: [], story_month: 6, draft: true };

  it('prefers a saved story, then a draft, then the default', () => {
    expect(resolveMonthStory({ month: 6, stories: [saved], drafts: [draft] }).kind).toBe('saved');
    expect(resolveMonthStory({ month: 6, stories: [], drafts: [draft] }).kind).toBe('draft');
    const fallback = resolveMonthStory({ month: 6, stories: [], drafts: [], babyName: 'Mia' });
    expect(fallback.kind).toBe('default');
    expect(fallback.story.title).toBe('Tastes of everything');
  });
});

describe('default story names', () => {
  it('treats the app’s stand-in names as no name', () => {
    const text = defaultMonthStory(3, 'Your little one').pages[0].text;
    expect(text).toContain('this month our little one found');
  });
});
