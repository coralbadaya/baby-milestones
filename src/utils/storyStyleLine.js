import { getStoryLanguage } from '../constants/storyLanguages.js';
import { getFolkTaleTemplate } from '../data/folkTaleTemplates.js';
import { getStoryScene } from '../data/storyScenes.js';
import { STORY_ART_STYLES, STORY_PERSONAS } from './storyGeneration.js';

/**
 * The story style in one line, for the row that opens the style sheet:
 * "Astronaut · English", and on Plus also the narrator and the art.
 * A folk tale replaces the dream, as it does when the story is written.
 */
export function storyStyleLine(choices = {}, { isPlus = false } = {}) {
  const { sceneId, folkEnabled, folkTemplateId, activeLanguage, persona, artStyle } = choices;
  const parts = [
    folkEnabled ? getFolkTaleTemplate(folkTemplateId).title : getStoryScene(sceneId).title,
    getStoryLanguage(activeLanguage).label,
  ];
  if (isPlus) {
    parts.push(STORY_PERSONAS.find((item) => item.id === persona)?.label);
    parts.push(STORY_ART_STYLES.find((item) => item.id === artStyle)?.label);
  }
  return parts.filter(Boolean).join(' · ');
}

/** The opening lines of a story, for its card. */
export function storyOpening(story, variants, language) {
  const pages = variants?.[language]?.pages || story?.pages || [];
  const first = pages.find((page) => typeof page?.text === 'string' && page.text.trim());
  return first ? first.text.trim() : '';
}

/** "3 of 5 free stories left", or null when there is no limit to mention. */
export function storyAllowanceLine({ isPlus, remaining, total }) {
  if (isPlus || !Number.isFinite(remaining) || !Number.isFinite(total)) return null;
  if (remaining <= 0) return `You have used your ${total} free stories.`;
  return `${remaining} of ${total} free ${total === 1 ? 'story' : 'stories'} left`;
}
