import { describe, expect, it } from 'vitest';
import {
  clampPage,
  commentInfo,
  isMissingFunctionError,
  pageCount,
  pageItems,
  pageOfItem,
  pageRangeLabel,
  pageWindow,
  reactionActionLabel,
  reactionInfo,
  shareInfo,
} from './communityEngagement';

const posts = Array.from({ length: 12 }, (_, i) => ({ id: `post-${i + 1}` }));

describe('feed paging', () => {
  it('counts pages and never reports fewer than one', () => {
    expect(pageCount(12)).toBe(3);
    expect(pageCount(5)).toBe(1);
    expect(pageCount(0)).toBe(1);
  });

  it('keeps a page number inside what exists', () => {
    expect(clampPage(0, 12)).toBe(1);
    expect(clampPage(9, 12)).toBe(3);
    expect(clampPage(Number.NaN, 12)).toBe(1);
  });

  it('slices the posts for a page', () => {
    expect(pageItems(posts, 1).map((p) => p.id)).toEqual(['post-1', 'post-2', 'post-3', 'post-4', 'post-5']);
    expect(pageItems(posts, 3).map((p) => p.id)).toEqual(['post-11', 'post-12']);
    expect(pageItems(posts, 99)).toHaveLength(2);
  });

  it('finds the page a linked post is on', () => {
    expect(pageOfItem(posts, (p) => p.id === 'post-7')).toBe(2);
    expect(pageOfItem(posts, (p) => p.id === 'missing')).toBeNull();
  });

  it('shows every page when there are few, and gaps when there are many', () => {
    expect(pageWindow(2, 4)).toEqual([1, 2, 3, 4]);
    expect(pageWindow(6, 12)).toEqual([1, null, 5, 6, 7, null, 12]);
    expect(pageWindow(1, 12)).toEqual([1, 2, null, 12]);
  });

  it('describes the range in words', () => {
    expect(pageRangeLabel(2, 12)).toBe('Showing 6–10 of 12 posts');
    expect(pageRangeLabel(3, 11)).toBe('Showing 11 of 11 posts');
    expect(pageRangeLabel(1, 1)).toBe('Showing 1 of 1 post');
    expect(pageRangeLabel(1, 0)).toBe('No posts');
  });
});

describe('hover info', () => {
  it('says how many people liked, and whether you are one of them', () => {
    expect(reactionInfo('heart', 0, false)).toBe('Send love — be the first');
    expect(reactionInfo('heart', 1, false)).toBe('1 person loved this');
    expect(reactionInfo('heart', 15, false)).toBe('15 people loved this');
    expect(reactionInfo('heart', 1, true)).toBe('You loved this · tap to undo');
    expect(reactionInfo('celebrate', 2, true)).toBe('You and 1 other · tap to undo');
    expect(reactionInfo('support', 8, true)).toBe('You and 7 others · tap to undo');
  });

  it('names the action for screen readers', () => {
    expect(reactionActionLabel('heart', false)).toBe('Send love');
    expect(reactionActionLabel('heart', true)).toBe('Take back your love');
  });

  it('describes comments and shares', () => {
    expect(commentInfo(0)).toBe('No comments yet — start the conversation');
    expect(commentInfo(1)).toBe('1 comment · tap to read');
    expect(shareInfo(0)).toBe('Not shared yet');
    expect(shareInfo(3)).toBe('Shared 3 times');
  });
});

describe('isMissingFunctionError', () => {
  it('recognises a database that has not had the migration yet', () => {
    expect(isMissingFunctionError({ code: 'PGRST202', message: 'x' })).toBe(true);
    expect(isMissingFunctionError({ message: 'Could not find the function public.toggle_community_memory_reaction' })).toBe(true);
    expect(isMissingFunctionError({ code: '42501', message: 'permission denied' })).toBe(false);
    expect(isMissingFunctionError(null)).toBe(false);
  });
});
