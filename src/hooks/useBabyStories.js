import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import { useBabyIdentity } from './useBabyIdentity';
import { generateDemoStory } from '../utils/storyGeneration';
import { buildStoryInsert } from '../utils/storyInsert';

function usableStory(data, opts) {
  if (data?.title && Array.isArray(data.pages) && data.pages.length) return data;
  return generateDemoStory({
    ...opts,
    sceneId: opts.sceneId || 'astronaut',
  });
}

export function useBabyStories() {
  const { user } = useAuth();
  const { babyProfileId } = useBabyIdentity();
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const refresh = useCallback(async () => {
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
  }, [babyProfileId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const generateStory = useCallback(async (opts, recordGeneration) => {
    setGenerating(true);
    try {
      let storyPayload;
      let quotaResult = null;
      if (recordGeneration) {
        const { data: quota, error: quotaErr } = await recordGeneration();
        if (quotaErr) throw quotaErr;
        quotaResult = quota;
        if (!quota?.allowed) {
          return { ok: false, blocked: true, quota };
        }
      }

      try {
        const { data, error } = await supabase.functions.invoke('generate-baby-story', {
          body: opts,
        });
        if (error) throw error;
        storyPayload = usableStory(data, opts);
      } catch {
        storyPayload = usableStory(null, opts);
      }

      if (!user?.id) {
        return { ok: false, error: 'Sign in to save this story.' };
      }

      const { data: saved, error: saveErr } = await supabase
        .from('baby_stories')
        .insert(buildStoryInsert({
          userId: user.id,
          babyProfileId,
          story: storyPayload,
          language: opts.language,
          folkTemplateId: opts.folkTemplateId,
          persona: opts.persona,
          artStyle: opts.artStyle,
        }))
        .select()
        .single();

      if (saveErr || !saved) {
        return { ok: false, error: 'This story could not be saved.' };
      }

      setStories((prev) => [saved, ...prev]);
      return { ok: true, story: saved, quota: quotaResult };
    } finally {
      setGenerating(false);
    }
  }, [babyProfileId, user?.id]);

  return { stories, loading, generating, refresh, generateStory };
}

export default useBabyStories;
