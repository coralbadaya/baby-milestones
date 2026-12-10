import { photosForMonth } from '../../../utils/bookProgress';
import AddPhotosButton from '../AddPhotosButton';

/**
 * The photos added to one month. They are that month's pages in the flipbook,
 * so they come before the story, not inside its options.
 */
function MonthPhotos({ month, photos = [], onUpload }) {
  const mine = photosForMonth(photos, month).filter((photo) => photo.data_url);
  const count = mine.length;

  return (
    <section className="baby-book-studio__section baby-book-glass" aria-labelledby="month-photos-heading">
      <h2 id="month-photos-heading" className="baby-book-studio__section-title">Photos</h2>
      <p className="baby-book-section-sub baby-book-studio__section-sub">
        {count === 0
          ? `Add photos from month ${month}. They become this month’s pages in the flipbook.`
          : `${count} ${count === 1 ? 'photo' : 'photos'} on this month’s pages in the flipbook.`}
      </p>

      {count > 0 && (
        <div className="baby-book-source-photos">
          {mine.map((photo) => (
            <figure key={photo.id} className="baby-book-source-photos__item">
              <img src={photo.data_url} alt={photo.caption || `Month ${month} photo`} loading="lazy" />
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

export default MonthPhotos;
