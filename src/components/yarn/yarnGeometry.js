/**
 * The shapes of a ball of yarn, worked out once. The ball is drawn in a
 * 100 × 100 box with its middle at 50,50 and a radius of 40.
 *
 * Wool on a ball lies in bands: each band is a set of strands wound side by
 * side round the ball, and each later band crosses the one under it. A strand
 * seen on a sphere is the front half of a tilted ring, so each is half an
 * ellipse: wide at the middle of the ball, short near its edge.
 */

export const BALL = { cx: 50, cy: 50, r: 40 };

/** Colours for each tone: the light side, the wool, the shade between strands, and the shine on a ply. */
export const YARN_TONES = {
  coral: { light: '#ffb7a3', base: '#ff6f4f', dark: '#b93f26', ply: '#ffd2c4', shadow: 'rgba(186, 62, 34, .34)' },
  peach: { light: '#ffd0bf', base: '#ff8a67', dark: '#c4553a', ply: '#ffe2d6', shadow: 'rgba(214, 78, 44, .3)' },
  lilac: { light: '#e4d9ff', base: '#9a7cf0', dark: '#5d40b8', ply: '#efe8ff', shadow: 'rgba(104, 74, 196, .3)' },
  butter: { light: '#ffeebf', base: '#f2b83d', dark: '#b07812', ply: '#fff5d6', shadow: 'rgba(196, 136, 20, .32)' },
  mint: { light: '#c8f4df', base: '#3cbd8a', dark: '#1b7d57', ply: '#e0faee', shadow: 'rgba(24, 134, 92, .3)' },
};

const f = (n) => Number(n.toFixed(2));

/**
 * One band of strands, before it is turned to its angle.
 * `tilt` is how far the rings lean toward the viewer (radians); `gap` is the
 * space between strands.
 */
function band(tilt, gap) {
  const { cx, cy, r } = BALL;
  const paths = [];
  const lean = Math.cos(tilt);
  const depth = Math.sin(tilt);
  for (let k = -r + gap / 2; k < r; k += gap) {
    const half = Math.sqrt(r * r - k * k);
    if (half < 3) continue;
    const y = cy + k * lean;
    const ry = Math.max(0.6, half * depth);
    // Lower half of the ring: the half that faces the viewer.
    paths.push(`M${f(cx - half)} ${f(y)}A${f(half)} ${f(ry)} 0 0 0 ${f(cx + half)} ${f(y)}`);
  }
  return paths.join('');
}

/**
 * The three bands. The first covers the whole ball; the other two lie over
 * part of it, each inside a lens, the way the last windings sit on top.
 */
export const BANDS = [
  { angle: -24, d: band(0.5, 5.2), lens: null },
  { angle: 62, d: band(0.62, 5.2), lens: { rx: 40, ry: 22, angle: 62, dx: 4, dy: 2 } },
  { angle: 128, d: band(0.4, 5.4), lens: { rx: 38, ry: 15, angle: 140, dx: -6, dy: 10 } },
];

/** The loose end leaving the ball at its lower right. */
export const TAIL = 'M80 70C88 78 91 86 99 88S112 86 118 90';
