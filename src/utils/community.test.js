import { describe, it, expect } from 'vitest';
import {
  rowToMemory, memoryStatusLabel, memoryPatchToRow, threadComments, babyAgeMonths, pickTodayPosts, latestComment,
} from './community';

describe('rowToMemory', () => {
  const baseRow = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    legacy_id: 'memory-seed-teething',
    type: 'tip',
    title: 'Baby Teething — What Worked for Us',
    content: 'Cold teething rings helped.',
    baby_age: '6 months',
    tags: ['teething', 'remedies'],
    created_at: '2026-05-28T10:00:00.000Z',
    reactions: { heart: 5, celebrate: 2, support: 3 },
  };

  it('maps Supabase row to feed memory with slug preferred over legacy id', () => {
    const memory = rowToMemory({ ...baseRow, slug: 'baby-teething-what-worked' });
    expect(memory.id).toBe('baby-teething-what-worked');
  });

  it('maps Supabase row to feed memory with legacy id when slug is absent', () => {
    const memory = rowToMemory(baseRow);
    expect(memory.id).toBe('memory-seed-teething');
    expect(memory.type).toBe('tip');
    expect(memory.title).toBe('Baby Teething — What Worked for Us');
    expect(memory.babyAge).toBe('6 months');
    expect(memory.tags).toEqual(['teething', 'remedies']);
    expect(memory.createdAt).toBe('2026-05-28T10:00:00.000Z');
  });

  it('normalizes reaction counts from jsonb', () => {
    const memory = rowToMemory(baseRow);
    expect(memory.reactions).toEqual({ heart: 5, celebrate: 2, support: 3 });
  });

  it('defaults missing reactions to zero', () => {
    const memory = rowToMemory({ ...baseRow, reactions: null });
    expect(memory.reactions).toEqual({ heart: 0, celebrate: 0, support: 0 });
  });

  it('maps nested comments with author_name and created_at', () => {
    const memory = rowToMemory(baseRow, [
      {
        id: 'comment-1',
        text: 'Trying the frozen washcloth tonight!',
        author_name: 'NewMom23',
        created_at: '2026-05-29T14:00:00.000Z',
      },
    ]);
    expect(memory.comments).toHaveLength(1);
    expect(memory.comments[0]).toEqual({
      id: 'comment-1',
      text: 'Trying the frozen washcloth tonight!',
      author: 'NewMom23',
      timestamp: '2026-05-29T14:00:00.000Z',
      parentId: null,
    });
  });

  it('uses uuid id when slug and legacy_id are absent', () => {
    const memory = rowToMemory({
      ...baseRow,
      slug: null,
      legacy_id: null,
      id: '550e8400-e29b-41d4-a716-446655440000',
    });
    expect(memory.id).toBe('550e8400-e29b-41d4-a716-446655440000');
  });
});

describe('memoryStatusLabel', () => {
  it('labels moderation statuses for admin', () => {
    expect(memoryStatusLabel('pending')).toBe('Pending');
    expect(memoryStatusLabel('published')).toBe('Published');
    expect(memoryStatusLabel('hidden')).toBe('Hidden');
  });
});

describe('memoryPatchToRow', () => {
  it('maps admin form fields to database columns', () => {
    const row = memoryPatchToRow({
      title: 'New title',
      content: 'Body',
      baby_age: '8 months',
      tags: ['sleep'],
      status: 'published',
      featured: true,
      author_name: 'Sam',
    });
    expect(row.title).toBe('New title');
    expect(row.baby_age).toBe('8 months');
    expect(row.tags).toEqual(['sleep']);
    expect(row.featured).toBe(true);
    expect(row.updated_at).toMatch(/^\d{4}-/);
  });

  it('clears optional string fields with null', () => {
    const row = memoryPatchToRow({ baby_age: '', author_name: '' });
    expect(row.baby_age).toBeNull();
    expect(row.author_name).toBeNull();
  });
});

describe('threadComments', () => {
  const c = (id, t, parentId = null) => ({ id, text: id, author: 'A', timestamp: `2026-12-0${t}T00:00:00Z`, parentId });

  it('groups replies under their comment, oldest first', () => {
    const threads = threadComments([c('r2', 5, 'a'), c('b', 3), c('a', 1), c('r1', 4, 'a')]);
    expect(threads.map((t) => t.comment.id)).toEqual(['a', 'b']);
    expect(threads[0].replies.map((r) => r.id)).toEqual(['r1', 'r2']);
    expect(threads[1].replies).toEqual([]);
  });

  it('shows a reply whose parent is gone as its own comment', () => {
    expect(threadComments([c('r', 2, 'missing')]).map((t) => t.comment.id)).toEqual(['r']);
  });

  it('carries parent_id from database rows', () => {
    const memory = rowToMemory({ id: 'x', type: 'tip', title: 't', content: 'c', created_at: '2026-12-01' }, [
      { id: 'k', text: 'hi', author_name: 'B', created_at: '2026-12-02', parent_id: 'p' },
    ]);
    expect(memory.comments[0].parentId).toBe('p');
  });
});

describe('babyAgeMonths', () => {
  it('reads the ages people type', () => {
    expect(babyAgeMonths('6 months')).toBe(6);
    expect(babyAgeMonths('1 year')).toBe(12);
    expect(babyAgeMonths('1 year 3 months')).toBe(15);
    expect(babyAgeMonths('2 weeks')).toBe(0);
    expect(babyAgeMonths('8')).toBe(8);
    expect(babyAgeMonths('newborn')).toBeNull();
    expect(babyAgeMonths(undefined)).toBeNull();
  });
});

describe('pickTodayPosts', () => {
  const now = new Date('2026-12-18T12:00:00Z');
  const post = (id, babyAge, daysAgo, likes = 0, comments = 0) => ({
    id,
    babyAge,
    createdAt: new Date(now - daysAgo * 86400000).toISOString(),
    reactions: { heart: likes, celebrate: 0, support: 0 },
    comments: Array.from({ length: comments }, (_, i) => ({ id: i })),
  });

  it('puts posts near the baby\'s age first', () => {
    const picked = pickTodayPosts(
      [post('old-near', '6 months', 60), post('new-far', '24 months', 1, 5, 2), post('near', '5 months', 30)],
      6,
      { now, limit: 2 },
    );
    expect(picked.map((p) => p.id)).toEqual(['near', 'old-near']);
  });

  it('without an age, prefers what people are talking about, then what is new', () => {
    const picked = pickTodayPosts(
      [post('quiet-old', null, 40), post('busy', null, 10, 8, 4), post('fresh', null, 0)],
      null,
      { now },
    );
    expect(picked.map((p) => p.id)).toEqual(['busy', 'fresh', 'quiet-old']);
  });

  it('returns at most the limit', () => {
    expect(pickTodayPosts([post('a', null, 1), post('b', null, 2), post('c', null, 3), post('d', null, 4)], null, { now })).toHaveLength(3);
  });
});

describe('latestComment', () => {
  it('is the newest comment or reply', () => {
    expect(latestComment({ comments: [
      { id: 1, timestamp: '2026-12-01' }, { id: 2, timestamp: '2026-12-03' }, { id: 3, timestamp: '2026-12-02' },
    ] }).id).toBe(2);
    expect(latestComment({ comments: [] })).toBeNull();
  });
});
