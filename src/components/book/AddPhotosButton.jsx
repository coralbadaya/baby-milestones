import { useRef, useState } from 'react';
import { uploadAlbumQueue } from '../../utils/albumUpload';
import Icon from '../Icon';
import AlbumUploadProgress from './AlbumUploadProgress';

/**
 * "Add photos": opens the phone's photo picker, uploads the chosen photos one
 * after another, and shows how far it has got. The book's home, a month and
 * Special pages all add photos this one way.
 *
 * @param {{
 *   onUpload?: (file: File) => Promise<unknown>,
 *   label?: string,
 *   variant?: 'primary' | 'ghost' | 'chip' | 'tile',
 *   className?: string,
 * }} props
 *
 * `chip` is the small frosted button on a month's cover; `tile` is the empty
 * square at the end of a photo grid. Both say how far an upload has got in
 * their own label, so they show no separate bar.
 */
function AddPhotosButton({ onUpload, label = 'Add photos', variant = 'primary', className = '' }) {
  const small = variant === 'chip' || variant === 'tile';
  const buttonClass = variant === 'chip'
    ? 'book-chip book-chip--action'
    : variant === 'tile'
      ? 'book-photo-grid__add'
      : `baby-book-btn baby-book-btn--${variant}`;
  const fileRef = useRef(null);
  const [progress, setProgress] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const onFile = async (e) => {
    // Copy the chosen files first: clearing the input empties its own list in Chrome.
    const files = Array.from(e.target.files || []);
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
    <div className={`baby-book-add-photos${small ? ` baby-book-add-photos--${variant}` : ''}${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        className={buttonClass}
        onClick={() => fileRef.current?.click()}
        disabled={uploading || !onUpload}
        aria-live={small ? 'polite' : undefined}
      >
        {small && <Icon name="plus" size={16} weight="bold" />}
        {progress
          ? (small ? `${progress.index} of ${progress.total}` : `Uploading ${progress.index} of ${progress.total}`)
          : label}
      </button>
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onFile} />
      {!small && <AlbumUploadProgress index={progress?.index} total={progress?.total} />}
      {error && (
        <p className="baby-book-studio__error" role="alert">{error}</p>
      )}
    </div>
  );
}

export default AddPhotosButton;
