import { clampBookMonth } from './bookStoryMonth.js';
import { isMissingColumnError } from './children.js';

/**
 * Row written to `baby_stories`. `user_id` has to match the signed-in user
 * or the row-level rule rejects the insert.
 *
 * `storyMonth` is the first-year month the story was written for. It is left
 * out when there is none, so the row also saves on a database that does not
 * have the `story_month` column yet.
 */
export function buildStoryInsert({
  userId,
  babyProfileId,
  story,
  language,
  folkTemplateId,
  persona,
  artStyle,
  storyMonth,
}) {
  const month = clampBookMonth(storyMonth);
  return {
    ...(month == null ? {} : { story_month: month }),
    user_id: userId,
    title: story?.title || 'A story',
    baby_profile_id: babyProfileId || null,
    pages: story?.pages || [],
    language: language || 'en',
    language_variants: story?.languageVariants || story?.language_variants || null,
    folk_template_id: folkTemplateId || null,
    persona: persona || 'gentle',
    art_style: artStyle || 'watercolor',
  };
}

/**
 * Save a story row. On a database that does not have `story_month` yet, the
 * row is saved again without the month, exactly as stories were saved before.
 *
 * @param {(row: object) => Promise<{ data?: any, error?: any }>} insert
 * @param {object} row from `buildStoryInsert`
 * @returns {Promise<{ data?: any, error?: any, monthMissing: boolean }>}
 *   `monthMissing` is true when the database turned the month away.
 */
export async function insertStoryRow(insert, row) {
  const first = await insert(row);
  if (!first?.error || !('story_month' in row) || !isMissingColumnError(first.error)) {
    return { data: first?.data, error: first?.error, monthMissing: false };
  }
  const plain = { ...row };
  delete plain.story_month;
  const second = await insert(plain);
  return { data: second?.data, error: second?.error, monthMissing: true };
}
