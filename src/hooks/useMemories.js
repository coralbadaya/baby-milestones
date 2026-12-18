import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import { rowToMemory } from '../utils/community';
import {
  COMMUNITY_MEMORIES_STORAGE_KEY,
  isCommunityMemoryUuid,
  mergeCommunityMemories,
  localOnlyMemories,
} from '../utils/communityMemories';
import { isMissingFunctionError } from '../utils/communityEngagement';
import { getVisitorId, peekVisitorId } from '../utils/visitorId';

const SIGN_IN_REQUIRED = { ok: false, reason: 'signin' };

const STORAGE_KEY = COMMUNITY_MEMORIES_STORAGE_KEY;

/** @type {import('../types/community').Memory[]} */
const SEED_MEMORIES = [
  {
    id: 'memory-seed-teething',
    type: 'tip',
    title: 'Baby Teething — What Worked for Us',
    content:
      'Cold teething rings + a little chamomile tea dabbed on gums were our lifesaver. Frozen washcloth knots helped on rough nights too.',
    babyAge: '6 months',
    tags: ['teething', 'remedies'],
    createdAt: '2026-05-28T10:00:00.000Z',
    reactions: { heart: 5, celebrate: 2, support: 3 },
    comments: [
      {
        id: 1,
        text: 'Trying the frozen washcloth tonight!',
        author: 'NewMom23',
        timestamp: '2026-05-29T14:00:00.000Z',
      },
    ],
  },
  {
    id: 'memory-seed-smile',
    type: 'milestone',
    title: 'First Real Smile',
    content: 'She smiled at her dad during tummy time today — we both cried a little.',
    babyAge: '2 months',
    tags: ['milestone', 'smile'],
    createdAt: '2026-05-25T09:00:00.000Z',
    reactions: { heart: 8, celebrate: 4, support: 1 },
    comments: [],
  },
];

function loadLocalMemories() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    /* use seed */
  }
  return SEED_MEMORIES;
}

async function fetchPublishedMemories() {
  const { data: rows, error } = await supabase
    .from('community_memories')
    .select('*')
    .eq('status', 'published')
    .order('created_at', { ascending: false });

  if (error || !rows?.length) return [];

  const ids = rows.map((r) => r.id);
  const { data: commentRows } = await supabase
    .from('community_memory_comments')
    .select('*')
    .in('memory_id', ids)
    .order('created_at');

  /** @type {Record<string, import('../types/community').MemoryComment[]>} */
  const byMemory = {};
  for (const comment of commentRows || []) {
    if (!byMemory[comment.memory_id]) byMemory[comment.memory_id] = [];
    byMemory[comment.memory_id].push({
      id: comment.id,
      text: comment.text,
      author: comment.author_name,
      timestamp: comment.created_at,
      parentId: comment.parent_id ?? null,
    });
  }

  return rows.map((row) => {
    const memory = rowToMemory(row, byMemory[row.id] || []);
    memory._dbId = row.id;
    memory._fromSupabase = true;
    return memory;
  });
}

/**
 * Which posts this person has liked, keyed by the post's database id.
 * Empty when the database has no like records yet, or nobody to look up.
 * @returns {Promise<Record<string, Record<string, boolean>>>}
 */
async function fetchMyReactions(userId) {
  const visitorId = userId ? null : peekVisitorId();
  if (!userId && !visitorId) return {};
  const { data, error } = await supabase.rpc('community_memory_my_reactions', { p_visitor_id: visitorId });
  if (error || !Array.isArray(data)) return {};
  const mine = {};
  for (const row of data) {
    if (!mine[row.memory_id]) mine[row.memory_id] = {};
    mine[row.memory_id][row.reaction] = true;
  }
  return mine;
}

export function useMemories() {
  const { user, profile } = useAuth();
  const [memories, setMemories] = useState(loadLocalMemories);
  const [submitStatus, setSubmitStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [remote, mine] = await Promise.all([
        fetchPublishedMemories(),
        fetchMyReactions(user?.id),
      ]);
      for (const memory of remote) memory.myReactions = mine[memory._dbId] || {};
      if (!cancelled) {
        if (remote.length) {
          setMemories(mergeCommunityMemories(remote, user?.id ? [] : loadLocalMemories(), {
            preferRemote: Boolean(user?.id),
          }));
        }
        setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    const localOnly = localOnlyMemories(memories);
    if (localOnly.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localOnly));
    }
  }, [memories]);

  /** @param {Omit<import('../types/community').Memory, 'id' | 'createdAt' | 'reactions' | 'comments'> & { tags?: string[] }} memory */
  const addMemory = useCallback(async (memory) => {
    if (user?.id) {
      setSubmitStatus(null);
      const { error } = await supabase.from('community_memories').insert({
        type: memory.type,
        title: memory.title,
        content: memory.content,
        baby_age: memory.babyAge ?? null,
        tags: memory.tags ?? [],
        author_id: user.id,
        author_name: profile?.display_name || user.email?.split('@')[0] || 'Member',
        status: 'pending',
      });

      if (error) {
        setSubmitStatus({ type: 'error', message: error.message });
        return { ok: false };
      }

      setSubmitStatus({
        type: 'pending',
        message: 'Thanks! Your post is pending review and will appear in the feed once approved.',
      });
      return { ok: true, pending: true };
    }

    // Not signed in: a post kept only in this browser would look published to
    // its writer and be invisible to everyone else, so it is not accepted.
    return SIGN_IN_REQUIRED;
  }, [user, profile]);

  /**
   * Add a comment. It is written to the database under the signed-in account;
   * nothing is kept only in the browser.
   * With `parentId`, it is a reply filed under that comment.
   * @param {string} memoryId @param {string} text @param {string} [author] @param {string | null} [parentId]
   * @returns {Promise<{ ok: boolean, reason?: 'signin' | 'unavailable' | 'error' }>}
   */
  const addComment = useCallback(async (memoryId, text, author, parentId = null) => {
    if (!user?.id) return SIGN_IN_REQUIRED;
    const target = memories.find((m) => m.id === memoryId);
    if (!target?._dbId) return { ok: false, reason: 'unavailable' };

    const { data, error } = await supabase
      .from('community_memory_comments')
      .insert({
        memory_id: target._dbId,
        text,
        author_name: author || profile?.display_name || user.email?.split('@')[0] || 'Member',
        ...(parentId ? { parent_id: parentId } : {}),
      })
      .select()
      .single();
    if (error || !data) return { ok: false, reason: 'error' };

    // Tell the person replied to and the post's writer by email. A mail that
    // fails must not undo the comment, so nothing waits on it.
    supabase.functions
      .invoke('community-comment-notify', { body: { commentId: data.id } })
      .catch(() => {});

    setMemories((prev) =>
      prev.map((m) =>
        m.id === memoryId
          ? {
              ...m,
              comments: [
                ...m.comments,
                {
                  id: data.id,
                  text: data.text,
                  author: data.author_name,
                  timestamp: data.created_at,
                  parentId: data.parent_id ?? null,
                },
              ],
            }
          : m,
      ),
    );
    return { ok: true };
  }, [memories, user, profile]);

  /**
   * Like or un-like a post. One like of each kind per person, stored in the
   * database; the total comes back from there.
   * @param {string} memoryId @param {'heart' | 'celebrate' | 'support'} kind
   */
  const reactToMemory = useCallback(async (memoryId, kind) => {
    const target = memories.find((m) => m.id === memoryId);
    if (!target) return;
    const wasMine = Boolean(target.myReactions?.[kind]);
    const next = !wasMine;

    const show = (reacted, reactions) => setMemories((prev) =>
      prev.map((m) => {
        if (m.id !== memoryId) return m;
        const before = Boolean(m.myReactions?.[kind]);
        const step = reacted === before ? 0 : (reacted ? 1 : -1);
        return {
          ...m,
          reactions: reactions
            ? {
                heart: Number(reactions.heart) || 0,
                celebrate: Number(reactions.celebrate) || 0,
                support: Number(reactions.support) || 0,
              }
            : { ...m.reactions, [kind]: Math.max(0, (m.reactions[kind] || 0) + step) },
          myReactions: { ...m.myReactions, [kind]: reacted },
        };
      }));

    show(next);
    const dbId = target._dbId || (isCommunityMemoryUuid(memoryId) ? memoryId : null);
    if (!dbId) return;

    const { data, error } = await supabase.rpc('toggle_community_memory_reaction', {
      p_memory_id: dbId,
      p_reaction: kind,
      p_visitor_id: user?.id ? null : getVisitorId(),
    });
    if (!error && data) {
      show(Boolean(data.reacted), data.reactions);
      return;
    }
    if (isMissingFunctionError(error) && next) {
      // Database not migrated yet: the older function still counts the like,
      // it just cannot record whose it is or take it back.
      await supabase.rpc('react_to_community_memory', { p_memory_id: dbId, p_reaction: kind });
      return;
    }
    show(wasMine);
  }, [memories, user]);

  /**
   * Record that a share control was used on a post.
   * @param {string} memoryId @param {'native' | 'whatsapp' | 'x' | 'facebook' | 'copy'} channel
   */
  const recordShare = useCallback(async (memoryId, channel) => {
    const target = memories.find((m) => m.id === memoryId);
    const dbId = target?._dbId || (isCommunityMemoryUuid(memoryId) ? memoryId : null);
    if (!dbId) return;
    const { data, error } = await supabase.rpc('record_community_memory_share', {
      p_memory_id: dbId,
      p_channel: channel,
      p_visitor_id: user?.id ? null : getVisitorId(),
    });
    if (error || typeof data !== 'number') return;
    setMemories((prev) => prev.map((m) => (m.id === memoryId ? { ...m, shares: data } : m)));
  }, [memories, user]);

  const deleteMemory = useCallback((memoryId) => {
    setMemories((prev) => prev.filter((m) => m.id !== memoryId && !m._fromSupabase));
  }, []);

  const refreshMemories = useCallback(async () => {
    const [remote, mine] = await Promise.all([
      fetchPublishedMemories(),
      fetchMyReactions(user?.id),
    ]);
    for (const memory of remote) memory.myReactions = mine[memory._dbId] || {};
    if (remote.length) {
      setMemories(mergeCommunityMemories(remote, user?.id ? [] : loadLocalMemories(), {
        preferRemote: Boolean(user?.id),
      }));
    }
  }, [user?.id]);

  return {
    memories,
    loading,
    addMemory,
    addComment,
    reactToMemory,
    recordShare,
    deleteMemory,
    submitStatus,
    refreshMemories,
    clearSubmitStatus: () => setSubmitStatus(null),
  };
}
