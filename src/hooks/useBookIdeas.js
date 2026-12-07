import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import { useBabyIdentity } from './useBabyIdentity';
import { scanAllBookIdeas } from '../utils/bookIdeaDetection';

export function useBookIdeas(albumPhotos, firstMoments, context = {}) {
  const { user } = useAuth();
  const { babyProfileId } = useBabyIdentity();
  const [savedIdeas, setSavedIdeas] = useState([]);
  const [generating, setGenerating] = useState(null);
  const [loading, setLoading] = useState(true);

  const scanned = useMemo(
    () => scanAllBookIdeas(albumPhotos, firstMoments, context),
    [albumPhotos, firstMoments, context],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase.from('book_ideas').select('*');
      // Each child has their own ideas.
      if (babyProfileId) query = query.eq('baby_profile_id', babyProfileId);
      const { data, error } = await query.order('updated_at', { ascending: false });
      if (error) throw error;
      setSavedIdeas(data || []);
    } catch {
      setSavedIdeas([]);
    } finally {
      setLoading(false);
    }
  }, [babyProfileId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const generateIdea = useCallback(async (conceptId, matchedPhotoIds, _meta) => {
    if (!user?.id) return null;
    setGenerating(conceptId);
    try {
      let result;
      try {
        const { data, error } = await supabase.functions.invoke('generate-book-idea', {
          body: {
            conceptId,
            matchedPhotoIds,
            occasionId: _meta?.occasionId,
          },
        });
        if (error || !data?.previewUrl) throw error || new Error('no preview');
        result = data;
      } catch {
        return { status: 'failed', conceptId, message: 'The layout could not be made.' };
      }

      const { data: saved, error: saveErr } = await supabase
        .from('book_ideas')
        .upsert({
          user_id: user.id,
          baby_profile_id: babyProfileId || null,
          concept_id: conceptId,
          status: result.status || 'preview',
          matched_photo_ids: matchedPhotoIds,
          preview_url: result.previewUrl || null,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id,baby_profile_id,concept_id' })
        .select()
        .single();

      if (!saveErr && saved) {
        setSavedIdeas((prev) => {
          const filtered = prev.filter((i) => i.concept_id !== conceptId);
          return [saved, ...filtered];
        });
      }
      return result;
    } finally {
      setGenerating(null);
    }
  }, [user?.id, babyProfileId]);

  const ideasWithStatus = useMemo(() => scanned.map((idea) => {
    const saved = savedIdeas.find((s) => s.concept_id === idea.id);
    return { ...idea, savedStatus: saved?.status, previewUrl: saved?.preview_url };
  }), [scanned, savedIdeas]);

  return { ideas: ideasWithStatus, loading, generating, refresh, generateIdea };
}

export default useBookIdeas;
