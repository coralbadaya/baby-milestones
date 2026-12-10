import { useRef, useState } from 'react';
import Icon from '../Icon';
import ImageWithFallback from '../ImageWithFallback';
import PremiumGate from '../PremiumGate';
import { PREMIUM_FEATURES } from '../../constants/premium';
import { BRAND_WATERMARK_SRC } from '../../constants/brandAssets';
import { interact } from '../../utils/haptics';
import { uploadAlbumQueue } from '../../utils/albumUpload';
import useMonthlyAlbum from '../../hooks/useMonthlyAlbum';
import AlbumUploadProgress from './AlbumUploadProgress';

function MonthlyAlbumSection({ currentMonth = 1 }) {
  const fileRef = useRef(null);
  const { photos, quota, isPlus, uploadPhoto, error } = useMonthlyAlbum(currentMonth);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [localError, setLocalError] = useState(null);

  const onPick = () => fileRef.current?.click();

  const onFile = async (e) => {
    // Copy the chosen files first: clearing the input empties its own list in Chrome.
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files?.length) return;
    setBusy(true);
    setLocalError(null);
    interact('tap', 'light');
    let first = true;
    const errors = await uploadAlbumQueue(files, async (file) => {
      await uploadPhoto(file, first ? caption : '');
      first = false;
    }, setProgress);
    setProgress(null);
    if (errors.length) setLocalError(errors[0]);
    else setCaption('');
    setBusy(false);
  };

  return (
    <div className="monthly-album">
      <p className="monthly-album__quota">
        {isPlus
          ? 'Unlimited HD photos on Plus'
          : `${quota.remaining} of ${quota.limit} photos left this month`}
      </p>

      <PremiumGate feature={PREMIUM_FEATURES.hdPhotos} compact={!quota.canUpload && !isPlus}>
        <div className="monthly-album__upload">
          <label className="monthly-album__caption">
            <span>Caption (optional)</span>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Month {currentMonth} moment"
            />
          </label>
          <button type="button" className="btn-primary" disabled={busy} onClick={onPick}>
            <Icon name="camera" size={18} />
            {progress ? `Uploading ${progress.index} of ${progress.total}` : 'Add photos'}
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onFile} />
          <AlbumUploadProgress index={progress?.index} total={progress?.total} />
        </div>
      </PremiumGate>

      {(error || localError) && <p className="auth-error" role="alert">{error || localError}</p>}

      <div className="monthly-album__grid">
        {photos.length === 0 ? (
          <p className="monthly-album__empty">Your monthly album is empty — add up to two photos free.</p>
        ) : (
          photos.map((photo) => (
            <figure key={photo.id} className="monthly-album__item card-accent-top">
              <ImageWithFallback
                src={photo.data_url}
                alt={photo.caption || 'Album photo'}
                watermarkSrc={!isPlus ? BRAND_WATERMARK_SRC : undefined}
                className="monthly-album__image"
              />
              {photo.caption && <figcaption>{photo.caption}</figcaption>}
            </figure>
          ))
        )}
      </div>
    </div>
  );
}

export default MonthlyAlbumSection;
