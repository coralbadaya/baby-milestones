function AlbumUploadProgress({ index = 0, total = 0 }) {
  if (!total) return null;
  const pct = Math.max(0, Math.min(100, Math.round((index / total) * 100)));
  return (
    <div className="baby-book-upload" role="status" aria-live="polite">
      <div className="baby-book-upload__track" aria-hidden="true">
        <div className="baby-book-upload__bar" style={{ width: `${pct}%` }} />
      </div>
      <p className="baby-book-upload__label">Uploading {index} of {total}</p>
    </div>
  );
}

export default AlbumUploadProgress;
