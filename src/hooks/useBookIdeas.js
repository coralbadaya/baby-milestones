import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import { useBabyIdentity } from './useBabyIdentity';
import { scanAllBookIdeas } from '../utils/bookIdeaDetection';
import { ideaInvokeBody, ideaOutcome } from '../utils/bookIdeaLayout';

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

  const generateIdea = useCallback(async (conceptId, matchedPhotoIds, meta) => {
    if (!user?.id) return ideaOutcome({ signedIn: false });
    setGenerating(conceptId);
    try {
      let data = null;
      let errorBody = null;
      try {
        const invoked = await supabase.functions.invoke('generate-book-idea', {
          body: ideaInvokeBody({
            conceptId,
            matchedPhotoIds,
            occasionId: meta?.occasionId,
            milestones: meta?.milestones,
            babyProfileId,
          }),
        });
        data = invoked.data;
        if (invoked.error?.context && typeof invoked.error.context.json === 'function') {
          errorBody = await invoked.error.context.json().catch(() => null);
        } else if (invoked.error?.message) {
          errorBody = { message: invoked.error.message };
        }
      } catch (err) {
        errorBody = { message: err?.message };
      }

      const outcome = ideaOutcome({ data, errorBody, signedIn: true });
      if (outcome.status === 'preview') {
        setSavedIdeas((prev) => {
          const row = {
            id: outcome.id,
            user_id: user.id,
            baby_profile_id: babyProfileId || null,
            concept_id: conceptId,
            status: 'preview',
            matched_photo_ids: matchedPhotoIds,
            preview_url: outcome.previewUrl,
            layout: outcome.layout,
            updated_at: new Date().toISOString(),
          };
          return [row, ...prev.filter((item) => item.concept_id !== conceptId)];
        });
      }
      return outcome;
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
