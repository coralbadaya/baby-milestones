import { describe, expect, it } from 'vitest';
import { storyAllowanceLine, storyOpening, storyStyleLine } from './storyStyleLine.js';

const choices = {
  sceneId: 'artist',
  activeLanguage: 'hi',
  persona: 'whimsical',
  artStyle: 'storybook',
  folkEnabled: false,
  folkTemplateId: 'starGift',
};

describe('storyStyleLine', () => {
  it('names the dream and the language', () => {
    expect(storyStyleLine(choices)).toBe('Artist · Hindi');
  });

  it('adds the narrator and the art on Plus', () => {
    expect(storyStyleLine(choices, { isPlus: true })).toBe('Artist · Hindi · Whimsical · Storybook ink');
  });

  it('names the folk tale in place of the dream', () => {
    expect(storyStyleLine({ ...choices, folkEnabled: true })).toBe('The Star\'s Gift · Hindi');
  });

  it('falls back to the first choices when nothing is chosen', () => {
    expect(storyStyleLine()).toBe('Astronaut · English');
    expect(storyStyleLine({ persona: 'nope' }, { isPlus: true })).toBe('Astronaut · English');
  });
});

describe('storyOpening', () => {
  const story = { pages: [{ text: '  ' }, { text: ' Once, a star. ' }, { text: 'Then more.' }] };

  it('is the first page with words', () => {
    expect(storyOpening(story)).toBe('Once, a star.');
  });

  it('uses the language the story is shown in', () => {
    const variants = { hi: { pages: [{ text: 'एक तारा था।' }] } };
    expect(storyOpening(story, variants, 'hi')).toBe('एक तारा था।');
    expect(storyOpening(story, variants, 'fr')).toBe('Once, a star.');
  });

  it('is empty with no pages', () => {
    expect(storyOpening(null)).toBe('');
    expect(storyOpening({ pages: [] })).toBe('');
  });
});

describe('storyAllowanceLine', () => {
  it('says nothing on Plus', () => {
    expect(storyAllowanceLine({ isPlus: true, remaining: 0, total: 5 })).toBeNull();
  });

  it('counts what is left', () => {
    expect(storyAllowanceLine({ isPlus: false, remaining: 3, total: 5 })).toBe('3 of 5 free stories left');
  });

  it('says when they are used', () => {
    expect(storyAllowanceLine({ isPlus: false, remaining: 0, total: 5 })).toBe('You have used your 5 free stories.');
  });

  it('says nothing when the count is unknown', () => {
    expect(storyAllowanceLine({ isPlus: false, remaining: undefined, total: 5 })).toBeNull();
  });
});
