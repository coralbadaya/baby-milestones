import AddPhotosButton from '../AddPhotosButton';

/** The photos in the book, which every special page is made from. */
function MemorySourceSection({ photos = [], onUpload }) {
  const count = photos.length;

  return (
    <section className="idea-memory-sources baby-book-glass" aria-labelledby="idea-photos-heading">
      <h2 id="idea-photos-heading" className="idea-memory-sources__title">Your photos</h2>
      <p className="baby-book-section-sub baby-book-studio__section-sub">
        {count === 0
          ? 'Special pages are made from the photos you add to the book.'
          : `${count} ${count === 1 ? 'photo' : 'photos'} in the book. Special pages are made from these.`}
      </p>

      {count > 0 && (
        <div className="baby-book-source-photos idea-memory-sources__strip">
          {photos.map((photo) => (
            <figure key={photo.id} className="baby-book-source-photos__item">
              {photo.dataUrl ? (
                <img src={photo.dataUrl} alt={photo.caption || 'Album photo'} loading="lazy" />
              ) : (
                <span className="idea-photo-select__thumb idea-photo-select__thumb--empty" />
              )}
              {photo.caption && <figcaption>{photo.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}

      <AddPhotosButton
        onUpload={onUpload}
        label={count === 0 ? 'Add photos' : 'Add more photos'}
        variant={count === 0 ? 'primary' : 'ghost'}
      />
    </section>
  );
}

export default MemorySourceSection;
