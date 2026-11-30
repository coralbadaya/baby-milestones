import { useRef, useState } from 'react';

function MemorySourceSection({ photos = [], onUpload }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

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
    <section className="idea-memory-sources baby-book-glass" aria-labelledby="idea-photos-heading">
      <h2 id="idea-photos-heading" className="idea-memory-sources__title">
        These photos are what the ideas use.
      </h2>

      {photos.length > 0 && (
        <div className="baby-book-source-photos idea-memory-sources__strip">
          {photos.map((photo) => (
            <figure key={photo.id} className="baby-book-source-photos__item">
              {photo.dataUrl ? (
                <img src={photo.dataUrl} alt={photo.caption || 'Album photo'} />
              ) : (
                <span className="idea-photo-select__thumb idea-photo-select__thumb--empty" />
              )}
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

export default MemorySourceSection;
