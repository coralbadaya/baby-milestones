import { useState } from 'react';
import { photoAlt } from '../../../utils/bookSamples';
import Carousel from '../../Carousel';
import Icon from '../../Icon';
import BookSheet from '../BookSheet';

/**
 * A month's photos, one at a time, with what can be done to each: make it the
 * month's cover, or remove it. Removing asks first, in place.
 */
function PhotoViewer({ month, photos = [], startAt = 0, canSetCover = false, onSetCover, onRemove, onClose }) {
  const [index, setIndex] = useState(startAt);
  // Counts the times the carousel is sent to a slide, so it opens there afresh.
  const [turn, setTurn] = useState(0);
  const [asking, setAsking] = useState(false);
  // After "Keep it", focus goes back to the Remove button it came from.
  const [keptOne, setKeptOne] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const at = Math.min(index, photos.length - 1);
  const photo = photos[at];
  if (!photo) return null;

  // The first photo is the cover: the chosen one, or the newest when none is chosen.
  const isCover = at === 0;

  const run = async (work, fallback) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(err?.message || fallback);
    } finally {
      setBusy(false);
    }
  };

  const remove = () => run(async () => {
    const last = photos.length === 1;
    await onRemove(photo.id);
    setAsking(false);
    if (last) onClose();
  }, 'Could not remove that photo.');

  // The chosen photo becomes the first one; show it there.
  const makeCover = () => run(async () => {
    await onSetCover(photo.id);
    setIndex(0);
    setTurn((n) => n + 1);
  }, 'Could not set the cover.');

  return (
    <BookSheet
      title={`Month ${month} photos`}
      onClose={onClose}
      size="wide"
      className="book-viewer"
      footer={asking ? (
        <div className="book-viewer__confirm" role="alertdialog" aria-label="Remove this photo?">
          <p className="book-viewer__ask">Remove this photo? It leaves the album for good.</p>
          <div className="book-viewer__actions">
            <button
              type="button"
              className="baby-book-btn baby-book-btn--ghost"
              onClick={() => { setAsking(false); setKeptOne(true); }}
              disabled={busy}
              autoFocus
            >
              Keep it
            </button>
            <button type="button" className="baby-book-btn baby-book-btn--danger" onClick={remove} disabled={busy}>
              {busy ? 'Removing…' : 'Remove photo'}
            </button>
          </div>
        </div>
      ) : (
        <div className="book-viewer__actions">
          {canSetCover && (
            <button
              type="button"
              className="baby-book-btn"
              onClick={makeCover}
              disabled={busy || isCover}
            >
              <Icon name={isCover ? 'check' : 'star'} size={16} weight="bold" />
              {isCover ? 'Cover photo' : 'Use as cover'}
            </button>
          )}
          <button
            type="button"
            className="baby-book-btn baby-book-btn--ghost"
            onClick={() => setAsking(true)}
            disabled={busy}
            autoFocus={keptOne}
          >
            <Icon name="trash" size={16} />
            Remove
          </button>
        </div>
      )}
    >
      <Carousel
        // Removing a photo, or choosing a cover, changes the order: start from the right slide.
        key={`${photos.map((item) => item.id).join()}:${turn}`}
        label={`Month ${month} photos`}
        slideName="Photo"
        count="number"
        startAt={at}
        onChange={(next) => { setIndex(next); setAsking(false); }}
        className="book-viewer__carousel"
      >
        {photos.map((item) => (
          <figure key={item.id} className="book-viewer__slide">
            <img src={item.data_url} alt={photoAlt(item, month)} decoding="async" draggable="false" />
            {item.caption && <figcaption>{item.caption}</figcaption>}
          </figure>
        ))}
      </Carousel>
      {error && <p className="baby-book-studio__error" role="alert">{error}</p>}
    </BookSheet>
  );
}

export default PhotoViewer;
