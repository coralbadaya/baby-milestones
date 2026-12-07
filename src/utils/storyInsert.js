/**
 * Row written to `baby_stories`. `user_id` has to match the signed-in user
 * or the row-level rule rejects the insert.
 */
export function buildStoryInsert({
  userId,
  babyProfileId,
  story,
  language,
  folkTemplateId,
  persona,
  artStyle,
}) {
  return {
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
