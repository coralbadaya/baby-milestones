const MAX_EDGE = 1600;

/**
 * Shrink a phone photo before it is uploaded. A file that is already a
 * modest JPEG is left as it is. Without canvas support, the original returns.
 * @param {File} file
 * @returns {Promise<File>}
 */
export async function shrinkAlbumImage(file) {
  if (!file?.type?.startsWith('image/')) {
    throw new Error('Please choose an image file.');
  }
  if (typeof createImageBitmap !== 'function') return file;

  const bitmap = await createImageBitmap(file);
  const longest = Math.max(bitmap.width, bitmap.height) || 1;
  const scale = Math.min(1, MAX_EDGE / longest);
  const alreadySmall = scale >= 1 && file.size < 1_500_000 && file.type === 'image/jpeg';
  if (alreadySmall) {
    bitmap.close?.();
    return file;
  }

  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Could not process image'))),
      'image/jpeg',
      0.82,
    );
  });
  const name = String(file.name || 'photo').replace(/\.\w+$/, '') || 'photo';
  return new File([blob], `${name}.jpg`, { type: 'image/jpeg' });
}

/**
 * Upload files one after another. A failed file is recorded and the rest continue.
 * @param {FileList|File[]} files
 * @param {(file: File) => Promise<unknown>} uploadOne
 * @param {(progress: { index: number, total: number }) => void} [onProgress]
 * @returns {Promise<string[]>} error messages
 */
export async function uploadAlbumQueue(files, uploadOne, onProgress) {
  const list = Array.from(files || []);
  const errors = [];
  for (let i = 0; i < list.length; i += 1) {
    onProgress?.({ index: i + 1, total: list.length });
    try {
      await uploadOne(list[i]);
    } catch (err) {
      errors.push(err?.message || 'Could not add photo');
    }
  }
  return errors;
}
