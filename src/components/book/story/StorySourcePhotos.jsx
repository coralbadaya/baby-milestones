import { useRef, useState } from 'react';
import { uploadAlbumQueue } from '../../../utils/albumUpload';
import AlbumUploadProgress from '../AlbumUploadProgress';

function StorySourcePhotos({ photos = [], onUpload }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const withImages = photos.filter((p) => p.data_url);

  const onFile = async (e) => {
    const files = e.target.files;
    e.target.value = '';
    if (!files?.length || !onUpload) return;
    setUploading(true);
    setError(null);
    const errors = await uploadAlbumQueue(files, (file) => onUpload(file), setProgress);
    setProgress(null);
    if (errors.length) setError(errors[0]);
    setUploading(false);
  };

  return (
    <section className="baby-book-studio__section baby-book-glass" aria-labelledby="story-photos-heading">
      <h3 id="story-photos-heading" className="baby-book-studio__section-title">Photos for the story</h3>
      <p className="baby-book-section-sub baby-book-studio__section-sub">
        These photos go in the story.
      </p>

      {withImages.length === 0 ? (
        <p className="baby-book-section-sub">No photos yet.</p>
      ) : (
        <div className="baby-book-source-photos">
          {withImages.slice(0, 6).map((photo) => (
            <figure key={photo.id} className="baby-book-source-photos__item">
              <img src={photo.data_url} alt={photo.caption || 'Album photo'} />
              {photo.caption && <figcaption>{photo.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}

      <div className="idea-memory-sources__actions">
        <button
          type="button"
          className="baby-book-btn baby-book-btn--primary"
          onClick={() => fileRef.current?.click()}
          disabled={uploading || !onUpload}
        >
          {progress ? `Uploading ${progress.index} of ${progress.total}` : 'Add photos'}
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onFile} />
      </div>
      <AlbumUploadProgress index={progress?.index} total={progress?.total} />

      {error && (
        <p className="idea-photo-select__error" role="alert">{error}</p>
      )}
    </section>
  );
}

export default StorySourcePhotos;
