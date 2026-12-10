import { useRef, useState } from 'react';
import { uploadAlbumQueue } from '../../utils/albumUpload';
import AlbumUploadProgress from './AlbumUploadProgress';

/**
 * "Add photos": opens the phone's photo picker, uploads the chosen photos one
 * after another, and shows how far it has got. The book's home, a month and
 * Special pages all add photos this one way.
 *
 * @param {{
 *   onUpload?: (file: File) => Promise<unknown>,
 *   label?: string,
 *   variant?: 'primary' | 'ghost',
 *   className?: string,
 * }} props
 */
function AddPhotosButton({ onUpload, label = 'Add photos', variant = 'primary', className = '' }) {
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
    <div className={`baby-book-add-photos${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        className={`baby-book-btn baby-book-btn--${variant}`}
        onClick={() => fileRef.current?.click()}
        disabled={uploading || !onUpload}
      >
        {progress ? `Uploading ${progress.index} of ${progress.total}` : label}
      </button>
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onFile} />
      <AlbumUploadProgress index={progress?.index} total={progress?.total} />
      {error && (
        <p className="baby-book-studio__error" role="alert">{error}</p>
      )}
    </div>
  );
}

export default AddPhotosButton;
