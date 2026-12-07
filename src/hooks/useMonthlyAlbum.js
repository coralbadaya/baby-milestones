import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useBabyIdentity } from './useBabyIdentity';
import useEntitlements from './useEntitlements';
import { supabase } from '../utils/supabaseClient';
import { fileToDataUrl } from '../utils/firstMomentsStorage';
import { shrinkAlbumImage } from '../utils/albumUpload';
import { ensurePrimaryBabyProfile } from '../utils/babyCloud';
import { createSignedUrl, uploadPrivateObject } from '../utils/storageUrl';
import { FIRST_MOMENT_CLOUD_MAX_FILE_BYTES } from '../constants/firstMoments';

const LOCAL_KEY = 'yarntrailsAlbumPhotos';

function loadLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocal(items) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(items));
}

async function hydratePhoto(row) {
  if (row?.data_url) return row;
  if (!row?.storage_path) return row;
  const url = await createSignedUrl(supabase, 'album-photos', row.storage_path);
  return { ...row, data_url: url };
}

export function useMonthlyAlbum(currentMonth = 1) {
  const { user } = useAuth();
  const { babyProfileId } = useBabyIdentity();
  const { state, isPlus, checkPhotoUpload, refreshUsage } = useEntitlements();
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const quota = {
    used: state.photos.used,
    limit: state.photos.limit,
    remaining: state.photos.remaining,
    canUpload: state.photos.canUpload,
  };

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (user) {
        let query = supabase
          .from('album_photos')
          .select('*')
          .eq('user_id', user.id);
        // Each child has their own album.
        if (babyProfileId) query = query.eq('baby_profile_id', babyProfileId);
        const { data, error: fetchErr } = await query.order('captured_at', { ascending: false });
        if (fetchErr) throw fetchErr;
        const hydrated = await Promise.all((data || []).map(hydratePhoto));
        setPhotos(hydrated);
      } else {
        setPhotos(loadLocal());
      }
    } catch (err) {
      setPhotos(loadLocal());
      setError(err.message || 'Could not load album photos');
    } finally {
      setLoading(false);
    }
  }, [user, babyProfileId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const uploadPhoto = useCallback(async (file, caption = '') => {
    const image = await shrinkAlbumImage(file);

    setError(null);

    if (user) {
      if (image.size > FIRST_MOMENT_CLOUD_MAX_FILE_BYTES) {
        throw new Error('File must be under 15MB.');
      }
      const { data: quotaResult, error: qErr } = await checkPhotoUpload();
      if (qErr) throw qErr;
      if (!quotaResult?.allowed) {
        throw new Error('Monthly photo limit reached — upgrade to Plus for unlimited HD uploads.');
      }

      const profileId = babyProfileId || (await ensurePrimaryBabyProfile(user.id))?.id || null;
      const id = crypto.randomUUID();
      const ext = image.type.includes('png') ? 'png' : 'jpg';
      const path = `${user.id}/${id}.${ext}`;
      await uploadPrivateObject(supabase, 'album-photos', path, image, image.type);

      const { data, error: insErr } = await supabase
        .from('album_photos')
        .insert({
          id,
          user_id: user.id,
          baby_profile_id: profileId,
          storage_path: path,
          caption: caption.trim() || null,
          photo_month: currentMonth,
          is_hd: isPlus,
        })
        .select()
        .single();

      if (insErr) throw insErr;
      await refreshUsage();
      const hydrated = await hydratePhoto(data);
      setPhotos((prev) => [hydrated, ...prev]);
      return hydrated;
    }

    const dataUrl = await fileToDataUrl(image);

    if (!state.photos.canUpload && !isPlus) {
      throw new Error('Sign in to sync your album, or upgrade to Plus.');
    }

    const entry = {
      id: crypto.randomUUID(),
      data_url: dataUrl,
      caption: caption.trim() || null,
      photo_month: currentMonth,
      captured_at: new Date().toISOString(),
    };
    const local = [entry, ...loadLocal()];
    saveLocal(local);
    setPhotos(local);
    return entry;
  }, [user, babyProfileId, currentMonth, isPlus, state.photos.canUpload, checkPhotoUpload, refreshUsage]);

  return {
    photos,
    loading,
    refresh,
    quota,
    isPlus,
    uploadPhoto,
    error,
  };
}

export default useMonthlyAlbum;
