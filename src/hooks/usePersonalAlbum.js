import { useEffect, useState } from 'react';

// Only the local dev server (scripts/vite-dev-api.mjs) serves /api/personal-album;
// on the live site the request would only ever answer 404.
const HAS_PERSONAL_ALBUM = import.meta.env.DEV;

/** Local-only album from the private `personal/` folder. Absent in production. */
export function usePersonalAlbum() {
  const [album, setAlbum] = useState(null);
  const [ready, setReady] = useState(!HAS_PERSONAL_ALBUM);

  useEffect(() => {
    if (!HAS_PERSONAL_ALBUM) return undefined;
    let cancel = false;
    fetch('/api/personal-album')
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancel && data?.pages?.length) setAlbum(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancel) setReady(true);
      });
    return () => {
      cancel = true;
    };
  }, []);

  return { album, ready };
}
