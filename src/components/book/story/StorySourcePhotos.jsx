import { useRef, useState } from 'react';

function StorySourcePhotos({ photos = [], onUpload }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const withImages = photos.filter((p) => p.data_url);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUpload) return;
    setUploading(true);
    setError(null);
    try {
      await onUpload(file);
    } catch (err) {
      setError(err.message || 'Could not add photo');
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="baby-book-studio__section baby-book-glass" aria-labelledby="story-photos-heading">
      <h3 id="story-photos-heading" className="baby-book-studio__section-title">Photos for this chapter</h3>
      <p className="baby-book-section-sub baby-book-studio__section-sub">
        These photos are used in this chapter.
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
          {uploading ? 'Adding…' : 'Add photos'}
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
      </div>

      {error && (
        <p className="idea-photo-select__error" role="alert">{error}</p>
      )}
    </section>
  );
}

export default StorySourcePhotos;
