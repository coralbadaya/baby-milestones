import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import { useBabyIdentity } from './useBabyIdentity';
import { callEdge } from '../utils/edgeCall';
import { buildStoryInsert, insertStoryRow } from '../utils/storyInsert';
import { cleanStory, clearStoryDrafts, readStoryDrafts, writeStoryDraft } from '../utils/storyDrafts';
import { clampBookMonth } from '../utils/bookStoryMonth';

/**
 * Whether the database has `baby_stories.story_month`. Until the migration
 * that adds it is applied, stories are saved without their month, as before.
 */
let storyMonthColumn = true;

/** What a parent is told when the writer could not write. Nothing is used up. */
export function writerMessage(code, message = '') {
  if (code === 'signed_out') return 'Sign in to have a story written.';
  if (code === 'offline') return 'You seem to be offline. Try again when you are back.';
  if (code === 'off') return 'The story writer is not switched on yet. Your story is still here, and you can edit every word.';
  return message || 'The story could not be written just now. Please try again.';
}

export function useBabyStories() {
  const { user } = useAuth();
  const { babyProfileId } = useBabyIdentity();
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  // Month stories edited while signed out, kept in this browser.
  const [drafts, setDrafts] = useState(() => readStoryDrafts(babyProfileId));
  const [draftsFor, setDraftsFor] = useState(babyProfileId);
  if (draftsFor !== babyProfileId) {
    setDraftsFor(babyProfileId);
    setDrafts(readStoryDrafts(babyProfileId));
  }

  const refresh = useCallback(async () => {
    // Stories are saved to an account, so there are none to load when signed out.
    if (!user?.id) {
      setStories([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      let query = supabase.from('baby_stories').select('*');
      // Each child has their own stories.
      if (babyProfileId) query = query.eq('baby_profile_id', babyProfileId);
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      setStories(data || []);
    } catch {
      setStories([]);
    } finally {
      setLoading(false);
    }
  }, [babyProfileId, user?.id]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Signed in with edits still in this browser: save each to the account once,
  // for a month that has no saved story yet, then forget them here.
  const moving = useRef(false);
  useEffect(() => {
    if (!user?.id || loading || moving.current) return;
    // Edits made before any child was picked ("local") go to the child picked now.
    const owners = babyProfileId ? [babyProfileId, null] : [null];
    const waiting = owners.flatMap((owner) => readStoryDrafts(owner).map((draft) => ({ ...draft, owner })));
    if (!waiting.length) return;
    moving.current = true;
    (async () => {
      const taken = new Set(stories.map((story) => clampBookMonth(story.story_month)));
      const done = new Map(owners.map((owner) => [owner, []]));
      const added = [];
      for (const draft of waiting) {
        if (taken.has(draft.story_month)) {
          done.get(draft.owner).push(draft.story_month);
          continue;
        }
        const row = buildStoryInsert({
          userId: user.id,
          babyProfileId,
          story: { title: draft.title, pages: draft.pages },
          language: 'en',
          storyMonth: storyMonthColumn ? draft.story_month : null,
        });
        const { data, error, monthMissing } = await insertStoryRow(
          (values) => supabase.from('baby_stories').insert(values).select().single(),
          row,
        );
        if (monthMissing) storyMonthColumn = false;
        if (!error && data) {
          done.get(draft.owner).push(draft.story_month);
          taken.add(draft.story_month);
          added.push(data);
        }
      }
      done.forEach((months, owner) => clearStoryDrafts(owner, months));
      setDrafts(readStoryDrafts(babyProfileId));
      if (added.length) setStories((prev) => [...added, ...prev]);
      moving.current = false;
    })();
  }, [babyProfileId, loading, stories, user?.id]);

  /**
   * Save a parent's own words for a month's story. Signed in, the story is
   * saved to the account: the one being edited is updated, or a new one is
   * added. Signed out, it is kept in this browser until they sign in.
   *
   * @param {{ month: number, title: string, pages: { type?: string, text: string }[], storyId?: string, language?: string }} input
   */
  const userId = user?.id;
  const saveEditedStory = useCallback(async ({ month, title, pages, storyId = null, language = 'en' }) => {
    const m = clampBookMonth(month);
    const clean = cleanStory({ title, pages });
    if (!clean.pages.length) return { ok: false, error: 'A story needs at least one page of words.' };

    if (!userId) {
      writeStoryDraft(babyProfileId, m, clean);
      const next = readStoryDrafts(babyProfileId);
      setDrafts(next);
      return { ok: true, story: next.find((d) => d.story_month === m), kind: 'draft' };
    }

    const existing = storyId ? stories.find((story) => story.id === storyId) : null;
    if (existing) {
      const variants = existing.language_variants && typeof existing.language_variants === 'object'
        ? existing.language_variants
        : null;
      const patch = {
        title: clean.title,
        pages: clean.pages,
        // The edit replaces the words in the language being read; other languages stay.
        ...(variants ? { language_variants: { ...variants, [language]: { language, ...clean } } } : {}),
      };
      const { data, error } = await supabase
        .from('baby_stories')
        .update(patch)
        .eq('id', existing.id)
        .select()
        .single();
      if (error || !data) return { ok: false, error: 'Your changes could not be saved.' };
      setStories((prev) => prev.map((story) => (story.id === data.id ? data : story)));
      return { ok: true, story: data, kind: 'saved' };
    }

    const row = buildStoryInsert({
      userId: userId,
      babyProfileId,
      story: clean,
      language,
      storyMonth: storyMonthColumn ? m : null,
    });
    const { data, error, monthMissing } = await insertStoryRow(
      (values) => supabase.from('baby_stories').insert(values).select().single(),
      row,
    );
    if (monthMissing) storyMonthColumn = false;
    if (error || !data) return { ok: false, error: 'Your story could not be saved.' };
    setStories((prev) => [data, ...prev]);
    return { ok: true, story: data, kind: 'saved' };
  }, [babyProfileId, stories, userId]);

  /**
   * Have a month's story written, and save it. The writer is asked first and
   * a free story is only counted once there is a story: a failure costs the
   * parent nothing, and nothing made from a template is passed off as written.
   */
  const generateStory = useCallback(async (opts, recordGeneration) => {
    // A story is saved to an account, so there is nothing to write when signed out.
    if (!user?.id) {
      return { ok: false, code: 'signed_out', error: writerMessage('signed_out') };
    }
    setGenerating(true);
    try {
      let storyPayload;
      try {
        storyPayload = await callEdge('generate-baby-story', opts);
      } catch (error) {
        return { ok: false, code: error?.code || 'failed', error: writerMessage(error?.code, error?.code === 'failed' ? '' : error?.message) };
      }
      if (!storyPayload?.title || !Array.isArray(storyPayload.pages) || !storyPayload.pages.length) {
        return { ok: false, code: 'failed', error: writerMessage('failed') };
      }

      let quotaResult = null;
      if (recordGeneration) {
        const { data: quota, error: quotaErr } = await recordGeneration();
        if (quotaErr) return { ok: false, code: 'failed', error: 'This story could not be saved.' };
        quotaResult = quota;
        if (!quota?.allowed) {
          return { ok: false, blocked: true, quota };
        }
      }

      const row = buildStoryInsert({
        userId: user.id,
        babyProfileId,
        story: storyPayload,
        language: storyPayload.language || opts.language,
        folkTemplateId: opts.folkTemplateId,
        persona: opts.persona,
        artStyle: opts.artStyle,
        // The first-year month this story is for (the month screen passes it as the age).
        storyMonth: storyMonthColumn ? opts.babyAgeMonths : null,
      });
      const { data: saved, error: saveErr, monthMissing } = await insertStoryRow(
        (values) => supabase.from('baby_stories').insert(values).select().single(),
        row,
      );
      if (monthMissing) storyMonthColumn = false;

      if (saveErr || !saved) {
        return { ok: false, error: 'This story could not be saved.' };
      }

      setStories((prev) => [saved, ...prev]);
      return { ok: true, story: saved, quota: quotaResult };
    } finally {
      setGenerating(false);
    }
  }, [babyProfileId, user?.id]);

  return { stories, drafts, loading, generating, refresh, generateStory, saveEditedStory };
}

export default useBabyStories;
