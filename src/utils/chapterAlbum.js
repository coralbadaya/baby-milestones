import { BOOK_CHAPTERS } from '../data/bookChapters.js';
import { clampBookMonth } from './bookStoryMonth.js';

/**
 * The first-year flipbook, built from the months and the photos added to them.
 *
 * Each photo sits on the month it was added to, oldest first, so "Photos for
 * month 6" really are month 6's pages. A month with no photo still gets its
 * page. Photos that carry no first-year month (added before months were
 * recorded, or after the first birthday) fill the months that have none, so
 * nothing a parent added goes missing from the book.
 *
 * A month's story is printed on that month's first page: the parent's own
 * words, or the story written for them. The newest story for a month wins.
 * The sample story every month starts with stays out, like sample pictures.
 *
 * @param {{
 *   babyName?: string,
 *   birthDate?: string,
 *   photos?: Array<{ data_url?: string, photo_month?: number }>,
 *   stories?: Array<{ title?: string, pages?: Array<{ text?: string }>, story_month?: number }>,
 * }} input
 */
export function chapterAlbum({ babyName = '', birthDate = '', photos = [], stories = [] } = {}) {
  const storyByMonth = new Map();
  for (const story of stories || []) {
    const month = clampBookMonth(story?.story_month);
    if (month == null || storyByMonth.has(month)) continue;
    const words = (story.pages || []).map((page) => String(page?.text ?? '').trim()).filter(Boolean);
    if (words.length) storyByMonth.set(month, { title: String(story.title || '').trim(), words });
  }

  const byMonth = new Map();
  const loose = [];
  // Photos arrive newest first; a month reads oldest first.
  for (const photo of [...(photos || [])].reverse()) {
    const src = photo?.data_url;
    if (!src) continue;
    const month = clampBookMonth(photo.photo_month);
    if (month == null) {
      loose.push(src);
    } else {
      byMonth.set(month, [...(byMonth.get(month) || []), src]);
    }
  }

  const pages = [];
  for (const chapter of BOOK_CHAPTERS) {
    let pictures = byMonth.get(chapter.month) || [];
    if (pictures.length === 0 && loose.length > 0) pictures = [loose.shift()];
    if (pictures.length === 0) pictures = [''];
    const story = storyByMonth.get(chapter.month);
    pictures.forEach((src, index) => {
      pages.push({
        file: src,
        src,
        monthLabel: `Month ${chapter.month}`,
        title: chapter.title,
        caption: chapter.caption,
        when: chapter.milestone,
        // The story sits beside the month's first photo.
        ...(story && index === 0 ? { storyTitle: story.title || chapter.title, story: story.words } : {}),
      });
    });
  }

  pages.push({
    ending: true,
    file: '',
    monthLabel: 'The close',
    title: 'The close',
    caption: 'One year of you. The next chapter is still being lived.',
    when: babyName || '',
  });

  return {
    title: babyName ? `${babyName}'s first year` : 'The first year',
    babyName: babyName || 'Your little one',
    dob: birthDate || '',
    pages,
  };
}

export default chapterAlbum;
