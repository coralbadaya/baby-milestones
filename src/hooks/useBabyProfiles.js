import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';

export function useBabyProfiles() {
  const { user } = useAuth();
  const userId = user?.id || null;
  const [profiles, setProfiles] = useState([]);
  const [capsules, setCapsules] = useState([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [profilesRes, capsulesRes] = await Promise.all([
        supabase.from('baby_profiles').select('*').order('is_primary', { ascending: false }),
        supabase.from('time_capsules').select('*').order('created_at', { ascending: false }),
      ]);
      setProfiles(profilesRes.data || []);
      setCapsules(capsulesRes.data || []);
    } catch {
      setProfiles([]);
      setCapsules([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createTimeCapsule = useCallback(async ({ babyProfileId, contentText, unlockAt, sealedForPrint = true }) => {
    if (!userId) throw new Error('Sign in required');
    const { data, error } = await supabase
      .from('time_capsules')
      .insert({
        user_id: userId,
        baby_profile_id: babyProfileId,
        content_text: contentText,
        unlock_at: unlockAt,
        sealed_for_print: sealedForPrint,
      })
      .select()
      .single();
    if (error) throw error;
    setCapsules((prev) => [data, ...prev]);
    return data;
  }, [userId]);

  const updateTimeCapsule = useCallback(async (id, contentText) => {
    if (!userId) throw new Error('Sign in required');
    const { data, error } = await supabase
      .from('time_capsules')
      .update({ content_text: contentText })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    setCapsules((prev) => prev.map((item) => (item.id === id ? data : item)));
    return data;
  }, [userId]);

  const deleteTimeCapsule = useCallback(async (id) => {
    if (!userId) throw new Error('Sign in required');
    const { error } = await supabase
      .from('time_capsules')
      .delete()
      .eq('id', id);
    if (error) throw error;
    setCapsules((prev) => prev.filter((item) => item.id !== id));
  }, [userId]);

  const primaryProfile = profiles.find((p) => p.is_primary) || profiles[0] || null;

  return {
    profiles,
    primaryProfile,
    capsules,
    loading,
    refresh,
    createTimeCapsule,
    updateTimeCapsule,
    deleteTimeCapsule,
  };
}

export default useBabyProfiles;
