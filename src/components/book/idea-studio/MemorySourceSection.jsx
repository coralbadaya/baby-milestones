import AddPhotosButton from '../AddPhotosButton';

/**
 * The top of Special pages: what they are, the photos they are made from, in
 * one line, and the way to add more. The photos themselves are on the months;
 * they are not listed again here.
 */
function MemorySourceSection({ photos = [], onUpload }) {
  const count = photos.length;

  return (
    <section className="idea-photos" aria-label="Photos in the album">
      <p className="idea-photos__line">
        {count === 0
          ? 'Extra pages for the album, made from your photos. Until you add some, they are shown with sample pictures.'
          : `Extra pages for the album, made from the ${count} ${count === 1 ? 'photo' : 'photos'} in it. Pick one to see what goes on it.`}
      </p>
      <AddPhotosButton
        onUpload={onUpload}
        label={count === 0 ? 'Add photos' : 'Add more photos'}
        variant={count === 0 ? 'primary' : 'ghost'}
        className="idea-photos__add"
      />
    </section>
  );
}

export default MemorySourceSection;
