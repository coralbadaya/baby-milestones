/**
 * Editorial color themes for long-form guides — keyed by primary hub tag.
 * One Daybreak hue per topic, the same hues Today and the baby book use.
 * White on `accent`, `accentDark` on `surface`, and `accent` on paper all pass 4.5:1.
 * The same values are written out in `global.css` (guide tags and `.guide-article--theme-*`).
 * Page bands (`--surface-{id}`) are paler tints of these hues.
 */

import { primaryTag } from './guideTags.js';

/** @typedef {{ id: string, label: string, tag: string | null, accent: string, accentDark: string, surface: string, onAccent: string }} GuideTheme */

/** @type {Record<string, GuideTheme>} */
export const GUIDE_THEMES = {
  default: {
    id: 'default',
    label: 'Trail',
    tag: null,
    accent: '#2D1F4E',
    accentDark: '#1A1432',
    surface: '#EFEAF7',
    onAccent: '#FFFFFF',
  },
  milestones: {
    id: 'milestones',
    label: 'Milestones',
    tag: 'milestones',
    accent: '#C9432A',
    accentDark: '#9E2F1B',
    surface: '#FFE9E0',
    onAccent: '#FFFFFF',
  },
  vaccines: {
    id: 'vaccines',
    label: 'Vaccines',
    tag: 'vaccines',
    accent: '#157A56',
    accentDark: '#0E5A3F',
    surface: '#E0F5EA',
    onAccent: '#FFFFFF',
  },
  food: {
    id: 'food',
    label: 'Food',
    tag: 'food',
    accent: '#8F6200',
    accentDark: '#6B4900',
    surface: '#FFF1CF',
    onAccent: '#FFFFFF',
  },
  play: {
    id: 'play',
    label: 'Play',
    tag: 'play',
    accent: '#2F62C9',
    accentDark: '#214896',
    surface: '#E3EDFD',
    onAccent: '#FFFFFF',
  },
  care: {
    id: 'care',
    label: 'Care',
    tag: 'care',
    accent: '#0E7490',
    accentDark: '#0A5568',
    surface: '#DFF3F7',
    onAccent: '#FFFFFF',
  },
  mom: {
    id: 'mom',
    label: 'Mom',
    tag: 'mom',
    accent: '#BF3A66',
    accentDark: '#8F2548',
    surface: '#FFE6EE',
    onAccent: '#FFFFFF',
  },
  memories: {
    id: 'memories',
    label: 'Memories',
    tag: 'memories',
    accent: '#6B4FC8',
    accentDark: '#4D379A',
    surface: '#EDE7FC',
    onAccent: '#FFFFFF',
  },
  compare: {
    id: 'compare',
    label: 'Compare',
    tag: 'compare',
    accent: '#4E4763',
    accentDark: '#332D45',
    surface: '#EDEBF2',
    onAccent: '#FFFFFF',
  },
};

/**
 * @param {{ slug?: string, category?: string, milestoneMonth?: number } | null | undefined} guide
 * @param {Record<string, string[]> | null} [overrides]
 */
export function resolveGuideTheme(guide, overrides = null) {
  const tag = primaryTag(guide, overrides);
  if (tag && GUIDE_THEMES[tag]) return GUIDE_THEMES[tag];
  return GUIDE_THEMES.default;
}

/** @param {GuideTheme} theme */
export function guideThemeClassName(theme) {
  return `guide-article--theme-${theme.id}`;
}