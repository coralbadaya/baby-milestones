import { useCallback, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { buildAlbumHtml } from '../../book/albumHtml';
import { chapterAlbum } from '../../utils/chapterAlbum';
import { useEntitlements } from '../../hooks/useEntitlements';
import { useBabyStories } from '../../hooks/useBabyStories';
import { PREMIUM_FEATURES } from '../../constants/premium';
import PremiumGate from '../PremiumGate';

function saveHtml(filename, html) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function FlipBookViewer({
  albumPhotos = [],
  personalAlbum = null,
  albumReady = true,
  babyName = '',
  birthDate = '',
  downloadSlot = null,
}) {
  const { isPlus } = useEntitlements();
  const [downloading, setDownloading] = useState(false);
  const personal = Boolean(personalAlbum?.pages?.length);
  // Each month's story is printed on that month's page: saved ones first, then
  // words kept in this browser.
  const { stories, drafts } = useBabyStories();
  const album = useMemo(
    () => (personal
      ? personalAlbum
      : chapterAlbum({ babyName, birthDate, photos: albumPhotos, stories: [...stories, ...drafts] })),
    [personal, personalAlbum, babyName, birthDate, albumPhotos, stories, drafts],
  );
  const html = useMemo(
    () => (albumReady ? buildAlbumHtml(album, { embedded: true, inlinePhotos: true }) : ''),
    [album, albumReady],
  );

  const downloadAlbum = useCallback(async () => {
    setDownloading(true);
    try {
      if (personal) {
        const response = await fetch('/api/personal-album/export');
        if (!response.ok) return;
        const blob = await response.blob();
        const match = /filename="([^"]+)"/.exec(response.headers.get('Content-Disposition') || '');
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = match?.[1] || 'first-year-3d-album.html';
        link.click();
        URL.revokeObjectURL(url);
        return;
      }
      saveHtml('first-year-3d-album.html', buildAlbumHtml(album));
    } finally {
      setDownloading(false);
    }
  }, [album, personal]);

  const downloadButton = (
    <button
      type="button"
      className="baby-book-btn baby-book-btn--ghost"
      onClick={downloadAlbum}
      disabled={!albumReady || downloading}
    >
      {downloading ? 'Preparing…' : 'Download a copy'}
    </button>
  );

  if (!albumReady) {
    return (
      <div className="baby-book-album">
        <div className="baby-book-album-frame baby-book-album-frame--loading" role="status">
          <span>Opening the album…</span>
        </div>
      </div>
    );
  }

  const viewer = (
    <div className="baby-book-album">
      {downloadSlot ? createPortal(downloadButton, downloadSlot) : downloadButton}
      <iframe
        className="baby-book-album-frame"
        title={album.title}
        srcDoc={html}
      />
    </div>
  );

  if (!isPlus && !personal) {
    return (
      <PremiumGate feature={PREMIUM_FEATURES.flipBookFull}>
        {viewer}
      </PremiumGate>
    );
  }

  return viewer;
}

export default FlipBookViewer;
