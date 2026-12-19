import { describe, expect, it } from 'vitest';
import { spline, twistPath } from './yarnPath';

const strokes = (d) => (d.match(/M[^M]+/g) || []).map((part) => part.match(/-?\d+\.?\d*/g).map(Number));

describe('twistPath', () => {
  it('lays one slanted stroke per turn of a ply along a straight strand', () => {
    const twist = strokes(twistPath('M0 0C100 0 200 0 300 0', { width: 5 }));
    // A turn every 0.78 of the width: 300 / 3.9.
    expect(twist.length).toBeGreaterThanOrEqual(76);
    expect(twist.length).toBeLessThanOrEqual(77);
    twist.forEach(([x0, y0, x1, y1]) => {
      // Each crosses the strand from one side to the other, leaning forward.
      expect(y0).toBeLessThan(0);
      expect(y1).toBeGreaterThan(0);
      expect(x1).toBeGreaterThan(x0);
      expect(Math.abs(y0)).toBeLessThan(2.5);
    });
  });

  it('follows a curve made by spline, and the S curves of the underline', () => {
    const d = spline([[0, 0], [40, 30], [10, 80], [60, 120]]);
    expect(strokes(twistPath(d)).length).toBeGreaterThan(30);
    expect(strokes(twistPath('M3 11 C 32 3 52 15 82 9 S 136 3 164 10')).length).toBeGreaterThan(35);
  });

  it('keeps the plies in shape when the picture is stretched', () => {
    const plain = strokes(twistPath('M0 0C100 0 200 0 300 0', { width: 5 }));
    const wide = strokes(twistPath('M0 0C100 0 200 0 300 0', { width: 5, sx: 2 }));
    // Twice as long on screen, so twice the turns, each half as long in the picture's own units.
    expect(wide.length).toBeGreaterThan(plain.length * 1.9);
    expect(wide[0][2] - wide[0][0]).toBeCloseTo((plain[0][2] - plain[0][0]) / 2, 0);
  });

  it('gives nothing for no path', () => {
    expect(twistPath('')).toBe('');
    expect(twistPath(undefined)).toBe('');
  });
});
