import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  approveAllPendingMemories,
  deleteMemoryComment,
  fetchAdminMemories,
  fetchAdminMemory,
  fetchMemoryEngagement,
  summarizeEngagement,
  updateMemory,
  updateMemoryComment,
} from './communityAdmin';

const mockFrom = vi.fn();
const mockRpc = vi.fn();

vi.mock('./supabaseClient', () => ({
  supabase: {
    from: (...args) => mockFrom(...args),
    rpc: (...args) => mockRpc(...args),
  },
}));

function chain(resolved) {
  const api = {
    select: vi.fn(() => api),
    eq: vi.fn(() => api),
    order: vi.fn(() => api),
    in: vi.fn(() => api),
    insert: vi.fn(() => api),
    update: vi.fn(() => api),
    delete: vi.fn(() => api),
    upsert: vi.fn(() => api),
    single: vi.fn(() => Promise.resolve(resolved)),
  };
  api.then = (onFulfilled, onRejected) => Promise.resolve(resolved).then(onFulfilled, onRejected);
  return api;
}

describe('communityAdmin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetchAdminMemories attaches comment counts from nested query', async () => {
    mockFrom.mockImplementation((table) => {
      if (table === 'community_memories') {
        return chain({
          data: [
            {
              id: 'uuid-1',
              title: 'First smile',
              status: 'published',
              community_memory_comments: [{ count: 2 }],
            },
          ],
          error: null,
        });
      }
      return chain({ data: [], error: null });
    });

    const rows = await fetchAdminMemories('published');
    expect(rows).toHaveLength(1);
    expect(rows[0].comment_count).toBe(2);
  });

  it('deleteMemoryComment removes comment by id', async () => {
    const deleteChain = chain({ error: null });
    mockFrom.mockReturnValue(deleteChain);

    await deleteMemoryComment('comment-uuid');
    expect(mockFrom).toHaveBeenCalledWith('community_memory_comments');
    expect(deleteChain.delete).toHaveBeenCalled();
    expect(deleteChain.eq).toHaveBeenCalledWith('id', 'comment-uuid');
  });

  it('approveAllPendingMemories publishes pending queue', async () => {
    const updateChain = chain({ error: null });
    mockFrom.mockReturnValue(updateChain);

    await approveAllPendingMemories();
    expect(mockFrom).toHaveBeenCalledWith('community_memories');
    expect(updateChain.update).toHaveBeenCalled();
    expect(updateChain.eq).toHaveBeenCalledWith('status', 'pending');
  });

  it('fetchAdminMemory loads a single post by id', async () => {
    mockFrom.mockReturnValue(chain({
      data: { id: 'uuid-1', title: 'First smile', status: 'pending' },
      error: null,
    }));

    const row = await fetchAdminMemory('uuid-1');
    expect(row.title).toBe('First smile');
    expect(mockFrom).toHaveBeenCalledWith('community_memories');
  });

  it('updateMemory patches editable fields', async () => {
    const updateChain = chain({
      data: { id: 'uuid-1', title: 'Updated', status: 'published' },
      error: null,
    });
    mockFrom.mockReturnValue(updateChain);

    const row = await updateMemory('uuid-1', {
      title: 'Updated',
      status: 'published',
      tags: ['sleep'],
    });
    expect(row.title).toBe('Updated');
    expect(updateChain.update).toHaveBeenCalled();
    expect(updateChain.eq).toHaveBeenCalledWith('id', 'uuid-1');
  });

  it('updateMemoryComment edits comment text and author', async () => {
    const updateChain = chain({
      data: { id: 'c-1', text: 'Edited', author_name: 'Mod' },
      error: null,
    });
    mockFrom.mockReturnValue(updateChain);

    const row = await updateMemoryComment('c-1', { text: 'Edited', author_name: 'Mod' });
    expect(row.text).toBe('Edited');
    expect(mockFrom).toHaveBeenCalledWith('community_memory_comments');
  });
});

describe('summarizeEngagement', () => {
  it('counts likes by kind and by who left them, and shares by channel', () => {
    const summary = summarizeEngagement(
      [
        { reaction: 'heart', user_id: 'u1' },
        { reaction: 'heart', user_id: null },
        { reaction: 'celebrate', user_id: null },
      ],
      [
        { channel: 'whatsapp', created_at: '2026-11-20T10:00:00Z' },
        { channel: 'copy', created_at: '2026-11-22T09:00:00Z' },
        { channel: 'whatsapp', created_at: '2026-11-21T08:00:00Z' },
      ],
    );
    expect(summary.likes).toEqual({ total: 3, members: 1, visitors: 2, byKind: { heart: 2, celebrate: 1, support: 0 } });
    expect(summary.shares.total).toBe(3);
    expect(summary.shares.byChannel).toEqual([
      { channel: 'whatsapp', label: 'WhatsApp', count: 2 },
      { channel: 'copy', label: 'Copied link', count: 1 },
    ]);
    expect(summary.shares.lastSharedAt).toBe('2026-11-22T09:00:00Z');
  });

  it('is all zeros for a post nobody has touched', () => {
    const summary = summarizeEngagement([], []);
    expect(summary.likes.total).toBe(0);
    expect(summary.shares).toEqual({ total: 0, byChannel: [], lastSharedAt: null });
  });
});

describe('fetchMemoryEngagement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reads the stored likes and shares for a post', async () => {
    mockFrom.mockImplementation((table) => chain(table === 'community_memory_reactions'
      ? { data: [{ reaction: 'heart', user_id: 'u1' }], error: null }
      : { data: [{ channel: 'x', created_at: '2026-11-22T09:00:00Z' }], error: null }));
    const result = await fetchMemoryEngagement('post-1');
    expect(result.available).toBe(true);
    expect(result.likes.total).toBe(1);
    expect(result.shares.byChannel).toEqual([{ channel: 'x', label: 'X', count: 1 }]);
  });

  it('says so when the database has no record tables yet', async () => {
    mockFrom.mockImplementation(() => chain({ data: null, error: { message: 'relation does not exist' } }));
    expect(await fetchMemoryEngagement('post-1')).toEqual({ available: false });
  });
});
