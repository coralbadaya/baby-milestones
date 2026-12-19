/**
 * A ball of yarn sits in a 100 × 100 box with its middle at 50,50 and a
 * radius of 40. The ball itself is a photograph (`YarnBall.jsx`); these are
 * the sizes and colours of what is drawn round it.
 */

export const BALL = { cx: 50, cy: 50, r: 40 };

/** Colours for each tone's loose end and shadow: the wool, the dark between its plies, the light on a ply. */
export const YARN_TONES = {
  coral: { light: '#ffb7a3', base: '#ff6f4f', dark: '#b93f26', ply: '#ffd2c4', shadow: 'rgba(186, 62, 34, .34)' },
  peach: { light: '#ffd0bf', base: '#ff8a67', dark: '#c4553a', ply: '#ffe2d6', shadow: 'rgba(214, 78, 44, .3)' },
  lilac: { light: '#e4d9ff', base: '#9a7cf0', dark: '#5d40b8', ply: '#efe8ff', shadow: 'rgba(104, 74, 196, .3)' },
  butter: { light: '#ffeebf', base: '#f2b83d', dark: '#b07812', ply: '#fff5d6', shadow: 'rgba(196, 136, 20, .32)' },
  mint: { light: '#c8f4df', base: '#3cbd8a', dark: '#1b7d57', ply: '#e0faee', shadow: 'rgba(24, 134, 92, .3)' },
};

/** The loose end leaving the ball at its lower right. */
export const TAIL = 'M80 70C88 78 91 86 99 88S112 86 118 90';
