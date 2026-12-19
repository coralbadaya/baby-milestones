import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import { callEdge } from '../utils/edgeCall';

/** The kinds of recording the voice bucket takes, and the file ending for each. */
const SAMPLE_TYPES = {
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
};

/** The content type a recording is saved as, and its file ending. */
export function sampleType(blobType = '') {
  const type = String(blobType || '').split(';')[0].trim().toLowerCase();
  const contentType = SAMPLE_TYPES[type] ? type : 'audio/webm';
  return { contentType, ext: SAMPLE_TYPES[contentType] };
}

/** Where a family member's recording from an invite link is kept: the bucket's invite folder. */
export function inviteSamplePath(token, profileId, blobType = '', now = Date.now()) {
  const { contentType, ext } = sampleType(blobType);
  return { path: `invites/${token}/${profileId}-${now}.${ext}`, contentType };
}

/** Where a parent's recording is kept: under their own folder, as the bucket's rules require. */
export function voiceSamplePath(userId, profileId, blobType = '', now = Date.now()) {
  const type = String(blobType || '').split(';')[0].trim().toLowerCase();
  const contentType = SAMPLE_TYPES[type] ? type : 'audio/webm';
  return {
    path: `${userId}/voice-samples/${profileId}-${now}.${SAMPLE_TYPES[contentType]}`,
    contentType,
  };
}

export function useVoiceProfiles() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [blessings, setBlessings] = useState([]);
  const [loading, setLoading] = useState(true);

  const userId = user?.id;

  const refresh = useCallback(async () => {
    // Voices belong to an account: there are none to load when signed out.
    if (!userId) {
      setProfiles([]);
      setBlessings([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [profilesRes, blessingsRes] = await Promise.all([
        supabase.from('voice_profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('voice_blessings').select('*, voice_profiles(display_name, role, language)').order('created_at', { ascending: false }),
      ]);
      setProfiles(profilesRes.data || []);
      setBlessings(blessingsRes.data || []);
    } catch {
      setProfiles([]);
      setBlessings([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createProfile = useCallback(async ({ role, displayName, language }) => {
    if (!user?.id) throw new Error('Sign in required');
    const { data, error } = await supabase
      .from('voice_profiles')
      .insert({
        owner_user_id: user.id,
        role: role || 'parent',
        display_name: displayName,
        language: language || 'en',
        status: 'pending',
      })
      .select()
      .single();
    if (error) throw error;
    setProfiles((prev) => [data, ...prev]);
    return data;
  }, [user?.id]);

  const createGrandparentInvite = useCallback(async (displayName, language) => {
    const profile = await createProfile({
      role: 'grandparent',
      displayName,
      language,
    });
    return profile;
  }, [createProfile]);

  const approveProfile = useCallback(async (profileId) => {
    const { data, error } = await supabase
      .from('voice_profiles')
      .update({ status: 'active' })
      .eq('id', profileId)
      .select()
      .single();
    if (error) throw error;
    setProfiles((prev) => prev.map((p) => (p.id === profileId ? data : p)));
    return data;
  }, []);

  /**
   * Make (or make again) the voice from a profile's saved recording.
   * Never throws: `{ ok, profile?, code?, message }` says what happened.
   */
  const makeVoice = useCallback(async (profileId) => {
    try {
      const result = await callEdge('clone-voice-profile', { profileId });
      if (result?.profile) {
        setProfiles((prev) => prev.map((p) => (p.id === profileId ? result.profile : p)));
      }
      return { ok: true, profile: result?.profile, message: result?.message || 'Your voice is ready.' };
    } catch (error) {
      const code = error?.code || 'failed';
      const message = code === 'off'
        ? 'Your recording is saved. Reading in your own voice is not switched on yet.'
        : code === 'offline'
          ? 'You seem to be offline. Your recording is saved; try again when you are back.'
          : error?.message && code !== 'failed'
            ? error.message
            : 'Your voice could not be made just now. Your recording is saved.';
      return { ok: false, code, message };
    }
  }, []);

  /**
   * Save a parent's recording and make their voice from it.
   * Never throws: `{ ok, profile?, code?, message }`.
   */
  const uploadVoiceSample = useCallback(async (profileId, blob) => {
    if (!userId) return { ok: false, code: 'signed_out', message: 'Sign in to record your voice.' };
    // The bucket only takes files under the parent's own folder.
    const { path, contentType } = voiceSamplePath(userId, profileId, blob?.type);
    const { error: uploadErr } = await supabase.storage
      .from('voice-notes')
      .upload(path, blob, { contentType, upsert: true });
    if (uploadErr) return { ok: false, code: 'upload_failed', message: 'Your recording could not be saved. Please try again.' };

    const { data, error } = await supabase
      .from('voice_profiles')
      .update({
        sample_storage_path: path,
        status: 'pending',
        consent_signed_at: new Date().toISOString(),
      })
      .eq('id', profileId)
      .select()
      .single();
    if (error || !data) return { ok: false, code: 'upload_failed', message: 'Your recording could not be saved. Please try again.' };
    setProfiles((prev) => prev.map((p) => (p.id === profileId ? data : p)));

    const made = await makeVoice(profileId);
    return made.ok ? made : { ...made, profile: data };
  }, [makeVoice, userId]);

  const getInviteUrl = useCallback((profile) => {
    if (!profile?.invite_token) return '';
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return `${base}/book/voice-invite/${profile.invite_token}`;
  }, []);

  return {
    profiles,
    blessings,
    loading,
    refresh,
    createProfile,
    createGrandparentInvite,
    approveProfile,
    uploadVoiceSample,
    makeVoice,
    getInviteUrl,
  };
}

export default useVoiceProfiles;
