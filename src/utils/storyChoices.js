export const STORY_CHOICES_KEY = 'yarntrailsStoryChoices';

export const STORY_CHOICE_DEFAULTS = {
  activeLanguage: 'en',
  sceneId: 'astronaut',
  folkEnabled: false,
  folkTemplateId: 'moonJourney',
  persona: 'gentle',
  artStyle: 'watercolor',
};

const CHOICE_KEYS = Object.keys(STORY_CHOICE_DEFAULTS);

export function storyChoicesStorageKey(babyProfileId) {
  return babyProfileId ? `${STORY_CHOICES_KEY}:${babyProfileId}` : STORY_CHOICES_KEY;
}

function pickChoices(value) {
  const next = {};
  if (!value || typeof value !== 'object') return next;
  for (const key of CHOICE_KEYS) {
    if (value[key] !== undefined) next[key] = value[key];
  }
  if (typeof next.folkEnabled !== 'boolean') delete next.folkEnabled;
  return next;
}

export function readStoryChoices(babyProfileId, storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(storyChoicesStorageKey(babyProfileId));
    if (!raw) return { ...STORY_CHOICE_DEFAULTS };
    return { ...STORY_CHOICE_DEFAULTS, ...pickChoices(JSON.parse(raw)) };
  } catch {
    return { ...STORY_CHOICE_DEFAULTS };
  }
}

export function writeStoryChoices(babyProfileId, choices, storage = globalThis.localStorage) {
  if (!storage) return;
  try {
    const payload = { ...STORY_CHOICE_DEFAULTS, ...pickChoices(choices) };
    storage.setItem(storyChoicesStorageKey(babyProfileId), JSON.stringify(payload));
  } catch {
    /* storage can be full or blocked */
  }
}
