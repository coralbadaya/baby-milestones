import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../utils/supabaseClient';
import { useBabyIdentity } from './useBabyIdentity';
import { generateDemoStory } from '../utils/storyGeneration';

export function useBabyStories() {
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
        storyPayload = data;
      } catch {
        storyPayload = generateDemoStory({
          ...opts,
          sceneId: opts.sceneId || 'astronaut',
        });
      }

      try {
        const { data: saved, error: saveErr } = await supabase
          .from('baby_stories')
          .insert({
            title: storyPayload.title,
            baby_profile_id: babyProfileId || null,
            pages: storyPayload.pages,
            language: opts.language || 'en',
            language_variants: storyPayload.languageVariants,
            folk_template_id: opts.folkTemplateId || null,
            persona: opts.persona || 'gentle',
            art_style: opts.artStyle || 'watercolor',
          })
          .select()
          .single();

        if (!saveErr && saved) {
          setStories((prev) => [saved, ...prev]);
          return { ok: true, story: saved, quota: quotaResult };
        }
      } catch {
        /* persist optional when offline / unsigned */
      }

      return { ok: true, story: storyPayload, quota: quotaResult };
    } finally {
      setGenerating(false);
    }
  }, [babyProfileId]);

  return { stories, loading, generating, refresh, generateStory };
}

export default useBabyStories;
