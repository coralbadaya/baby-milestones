import { describe, expect, it } from 'vitest';
import { readStoryChoices, storyChoicesStorageKey, writeStoryChoices } from './storyChoices';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

describe('story choices', () => {
  it('keeps Hindi for one child and English for another', () => {
    const storage = memoryStorage();
    writeStoryChoices('child-a', {
      activeLanguage: 'hi',
      sceneId: 'moon',
      folkEnabled: true,
      folkTemplateId: 'riverCrossing',
      persona: 'whimsical',
      artStyle: 'storybook',
    }, storage);

    const saved = readStoryChoices('child-a', storage);
    expect(saved.activeLanguage).toBe('hi');
    expect(saved.persona).toBe('whimsical');
    expect(saved.artStyle).toBe('storybook');
    expect(saved.folkEnabled).toBe(true);
    expect(readStoryChoices('child-b', storage).activeLanguage).toBe('en');
    expect(storyChoicesStorageKey('child-a')).toBe('yarntrailsStoryChoices:child-a');
  });
});
