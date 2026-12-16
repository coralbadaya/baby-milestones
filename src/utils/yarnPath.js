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

/** Give every layer of a strand (and any reveal paths passed) the same path. */
export function setStrandPath(strand, d, ...more) {
  strand?.querySelectorAll('path').forEach((path) => path.setAttribute('d', d));
  more.forEach((path) => path?.setAttribute('d', d));
}
