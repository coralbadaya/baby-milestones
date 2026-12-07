import { describe, expect, it } from 'vitest';
import { shrinkAlbumImage, uploadAlbumQueue } from './albumUpload';

describe('uploadAlbumQueue', () => {
  it('continues after one file fails', async () => {
    const seen = [];
    const progress = [];
    const errors = await uploadAlbumQueue(
      [{ name: 'a' }, { name: 'b' }, { name: 'c' }],
      async (file) => {
        seen.push(file.name);
        if (file.name === 'b') throw new Error('Too large');
      },
      (step) => progress.push(step),
    );

    expect(seen).toEqual(['a', 'b', 'c']);
    expect(errors).toEqual(['Too large']);
    expect(progress).toEqual([
      { index: 1, total: 3 },
      { index: 2, total: 3 },
      { index: 3, total: 3 },
    ]);
  });
});

describe('shrinkAlbumImage', () => {
  it('rejects a file that is not an image', async () => {
    await expect(shrinkAlbumImage({ type: 'text/plain', name: 'note.txt' })).rejects.toThrow('image');
  });
});
