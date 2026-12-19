/**
 * Drawing yarn: the curve a strand follows, shared by the thread down Today
 * (`home/YarnTrail.jsx`) and the thread that leads the Album journey
 * (`journey/JourneyThread.jsx`).
 */

/** A smooth curve through points (Catmull-Rom, written as cubic curves). */
export function spline(points) {
  if (!points.length) return '';
  let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/**
 * Points for one small loop of yarn at `at`, as a strand heading `dir`
 * (1 right, -1 left) makes when it turns over on itself.
 */
export function loopPoints([x, y], dir = 1, size = 16) {
  const s = size;
  return [
    [x - dir * s, y + 2],
    [x + dir * s * 0.75, y - s * 0.25],
    [x + dir * s * 1.05, y - s * 1.3],
    [x, y - s * 1.85],
    [x - dir * s * 1.05, y - s * 1.3],
    [x - dir * s * 0.75, y - s * 0.25],
    [x + dir * s, y + 2],
  ];
}

const NUMBER = /-?\d*\.?\d+(?:e-?\d+)?/gi;

/** The points of a path made of M, C and S (absolute), close enough together to walk along. */
function flatten(d, sx, sy) {
  const points = [];
  let at = null;
  let handle = null;
  const curve = (c1, c2, to) => {
    const from = at;
    const span = Math.hypot((to[0] - from[0]) * sx, (to[1] - from[1]) * sy)
      + Math.hypot((c1[0] - from[0]) * sx, (c1[1] - from[1]) * sy)
      + Math.hypot((to[0] - c2[0]) * sx, (to[1] - c2[1]) * sy);
    const steps = Math.min(400, Math.max(4, Math.ceil(span / 3)));
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      const u = 1 - t;
      const a = u * u * u;
      const b = 3 * u * u * t;
      const c = 3 * u * t * t;
      const e = t * t * t;
      points.push([
        (a * from[0] + b * c1[0] + c * c2[0] + e * to[0]) * sx,
        (a * from[1] + b * c1[1] + c * c2[1] + e * to[1]) * sy,
      ]);
    }
    at = to;
    handle = c2;
  };
  (d.match(/[MCS][^MCS]*/g) || []).forEach((part) => {
    const n = (part.match(NUMBER) || []).map(Number);
    if (part[0] === 'M') {
      at = [n[0], n[1]];
      handle = null;
      points.push([at[0] * sx, at[1] * sy]);
    } else if (part[0] === 'C') {
      for (let i = 0; i + 5 < n.length; i += 6) curve([n[i], n[i + 1]], [n[i + 2], n[i + 3]], [n[i + 4], n[i + 5]]);
    } else {
      for (let i = 0; i + 3 < n.length; i += 4) {
        // S: the first handle mirrors the last one.
        const c1 = handle ? [2 * at[0] - handle[0], 2 * at[1] - handle[1]] : at;
        curve(c1, [n[i], n[i + 1]], [n[i + 2], n[i + 3]]);
      }
    }
  });
  return points;
}

/**
 * The twist of a strand of wool along the path `d`: one short slanted stroke
 * for each turn of a ply, side by side all the way along. Stroked with round
 * ends a little under half the strand's width, the strokes read as plies
 * wound round each other, and their ends give the strand a rope's bumpy edge.
 *
 * `width` is the strand's thickness on screen. `sx` and `sy` say how far the
 * picture is stretched (a headline's underline is), so the plies keep their
 * shape. The path may use M, C and S, which is all `spline` and the fixed
 * shapes here make.
 */
export function twistPath(d, { width = 5, sx = 1, sy = 1 } = {}) {
  if (!d) return '';
  const points = flatten(d, sx, sy);
  const pitch = width * 0.78;
  const across = width * 0.37;
  const along = width * 0.31;
  let out = '';
  let next = pitch / 2;
  let walked = 0;
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const length = Math.hypot(x1 - x0, y1 - y0);
    if (!length) continue;
    const tx = (x1 - x0) / length;
    const ty = (y1 - y0) / length;
    while (next <= walked + length) {
      const t = next - walked;
      const cx = x0 + tx * t;
      const cy = y0 + ty * t;
      const dx = tx * along - ty * across;
      const dy = ty * along + tx * across;
      out += `M${((cx - dx) / sx).toFixed(1)} ${((cy - dy) / sy).toFixed(1)}L${((cx + dx) / sx).toFixed(1)} ${((cy + dy) / sy).toFixed(1)}`;
      next += pitch;
    }
    walked += length;
  }
  return out;
}

/** How thick a strand is on screen (`--yarn`, in px). */
export function strandWidth(strand) {
  return parseFloat(getComputedStyle(strand).getPropertyValue('--yarn')) || 5;
}

/**
 * Give every layer of a strand (and any reveal paths passed) the same path.
 * The layers that carry the twist (`data-twist`) get the twist of it. Asking
 * again with the same path does nothing, so it is cheap to call every frame.
 */
export function setStrandPath(strand, d, ...more) {
  if (!strand || strand.dataset.path === d) return;
  strand.dataset.path = d;
  const twist = twistPath(d, { width: strandWidth(strand) });
  strand.querySelectorAll('path').forEach((path) => path.setAttribute('d', 'twist' in path.dataset ? twist : d));
  more.forEach((path) => path?.setAttribute('d', d));
}
