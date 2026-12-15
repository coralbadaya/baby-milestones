import { describe, expect, it } from 'vitest';
import { chapterAlbum } from './chapterAlbum';

const photo = (month, url) => ({ id: url, photo_month: month, data_url: url });
const monthPages = (album, month) => album.pages.filter((page) => page.monthLabel === `Month ${month}`);

describe('the first-year flipbook', () => {
  it('with no photos is twelve month pages and the close', () => {
    const album = chapterAlbum({ babyName: 'Maya', birthDate: '2026-03-01' });
    expect(album.pages).toHaveLength(13);
    expect(album.pages.slice(0, 12).map((page) => page.monthLabel)).toEqual(
      Array.from({ length: 12 }, (_, i) => `Month ${i + 1}`),
    );
    expect(album.pages.slice(0, 12).every((page) => page.file === '' && page.src === '')).toBe(true);
    expect(album.pages[12]).toMatchObject({ ending: true, when: 'Maya' });
    expect(album).toMatchObject({ title: "Maya's first year", babyName: 'Maya', dob: '2026-03-01' });
  });

  it('puts each photo on the month it was added to', () => {
    const album = chapterAlbum({ photos: [photo(6, 'six.jpg'), photo(2, 'two.jpg')] });
    expect(monthPages(album, 6).map((page) => page.file)).toEqual(['six.jpg']);
    expect(monthPages(album, 2).map((page) => page.file)).toEqual(['two.jpg']);
    expect(monthPages(album, 1).map((page) => page.file)).toEqual(['']);
    expect(monthPages(album, 6)[0]).toMatchObject({ title: 'Tastes of everything', src: 'six.jpg' });
  });

  it('gives a month one page for each of its photos, oldest first', () => {
    // The album lists photos newest first.
    const album = chapterAlbum({ photos: [photo(6, 'newest.jpg'), photo(6, 'middle.jpg'), photo(6, 'oldest.jpg')] });
    expect(monthPages(album, 6).map((page) => page.file)).toEqual(['oldest.jpg', 'middle.jpg', 'newest.jpg']);
    expect(album.pages).toHaveLength(15);
    // The months stay in order around it.
    expect(album.pages.map((page) => page.monthLabel).indexOf('Month 7')).toBe(8);
  });

  it('photos with no first-year month fill the months that have none, so none go missing', () => {
    const album = chapterAlbum({
      photos: [photo(20, 'toddler.jpg'), photo(null, 'undated.jpg'), photo(1, 'first.jpg')],
    });
    expect(monthPages(album, 1).map((page) => page.file)).toEqual(['first.jpg']);
    // Oldest of the loose photos first, into the first empty months.
    expect(monthPages(album, 2).map((page) => page.file)).toEqual(['undated.jpg']);
    expect(monthPages(album, 3).map((page) => page.file)).toEqual(['toddler.jpg']);
    expect(album.pages.filter((page) => page.file).length).toBe(3);
  });

  it('skips photos that have not loaded, and anything that is not a photo', () => {
    const album = chapterAlbum({ photos: [{ id: 'a', photo_month: 3 }, null, undefined, photo(3, 'ok.jpg')] });
    expect(monthPages(album, 3).map((page) => page.file)).toEqual(['ok.jpg']);
    expect(album.pages).toHaveLength(13);
  });

  it('has a plain title until the baby has a name', () => {
    expect(chapterAlbum()).toMatchObject({ title: 'The first year', babyName: 'Your little one', dob: '' });
  });

  it("prints a month's story on that month's first page only", () => {
    const album = chapterAlbum({
      photos: [photo(6, 'b.jpg'), photo(6, 'a.jpg')],
      stories: [
        { title: 'Avocado', story_month: 6, pages: [{ text: ' First taste. ' }, { text: '' }, { text: 'Green chin.' }] },
        { title: 'Older', story_month: 6, pages: [{ text: 'An older story.' }] },
        { title: 'No month', pages: [{ text: 'Loose.' }] },
        { title: 'Empty', story_month: 2, pages: [] },
      ],
    });
    const six = monthPages(album, 6);
    expect(six[0]).toMatchObject({ file: 'a.jpg', storyTitle: 'Avocado', story: ['First taste.', 'Green chin.'] });
    expect(six[0].title).toBe('Tastes of everything');
    expect(six[1].story).toBeUndefined();
    expect(album.pages.filter((page) => page.story)).toHaveLength(1);
  });

  it('a month with a story and no photo still carries the story', () => {
    const album = chapterAlbum({ stories: [{ title: '', story_month: 10, pages: [{ text: 'One hand.' }] }] });
    expect(monthPages(album, 10)[0]).toMatchObject({ file: '', storyTitle: 'Cruising', story: ['One hand.'] });
  });
});
