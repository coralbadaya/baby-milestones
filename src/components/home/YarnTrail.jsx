import { useEffect, useId, useRef } from 'react';
import { clamp, onScrollFrame } from '../../utils/scrollScenes';
import { prefersReducedMotion } from '../../utils/viewTransition';
import { setStrandPath, spline } from '../../utils/yarnPath';
import YarnStrand from '../yarn/YarnStrand';

/** How many points along the thread the scroll position is matched against. */
const SAMPLES = 480;
/** The thread's tip sits this far down the screen. */
const EYE_LINE = 0.62;
/** How long the underline takes to draw (its delay plus its run, in CSS). */
const UNDERLINE_MS = 1300;

/** Where an element sits inside `root`, from layout alone (transforms ignored). */
function place(element, root) {
  let left = 0;
  let top = 0;
  let node = element;
  while (node && node !== root) {
    left += node.offsetLeft;
    top += node.offsetTop;
    node = node.offsetParent;
  }
  return { left, top, width: element.offsetWidth, height: element.offsetHeight };
}

/**
 * Where the headline's underline ends inside `root`, and which way it is
 * heading there. Read from the drawn line itself, so the thread starts on the
 * exact spot at any size of type.
 */
function underlineEnd(mark, root) {
  const box = place(mark, root);
  const fallback = { start: [box.left + box.width * 0.985, box.top + box.height * 0.94], heading: [1, 0] };
  const svg = mark.querySelector('svg');
  const line = svg?.querySelector('path');
  const view = svg?.viewBox?.baseVal;
  if (!line || !view?.width || !view.height || typeof line.getTotalLength !== 'function') return fallback;
  const markRect = mark.getBoundingClientRect();
  const svgRect = svg.getBoundingClientRect();
  if (!svgRect.width || !svgRect.height) return fallback;
  const sx = svgRect.width / view.width;
  const sy = svgRect.height / view.height;
  const length = line.getTotalLength();
  const tip = line.getPointAtLength(length);
  const before = line.getPointAtLength(Math.max(0, length - 6));
  const dx = (tip.x - before.x) * sx;
  const dy = (tip.y - before.y) * sy;
  const size = Math.hypot(dx, dy) || 1;
  return {
    start: [box.left + (svgRect.left - markRect.left) + tip.x * sx, box.top + (svgRect.top - markRect.top) + tip.y * sy],
    heading: [dx / size, dy / size],
  };
}

/**
 * The route: from the end of the headline's underline, down the page's
 * margins, across every gap between sections, to the ball of yarn.
 */
function route(root, svg) {
  const startAt = root.querySelector('[data-trail-start]');
  const endAt = root.querySelector('[data-trail-end]');
  if (!startAt || !endAt) return null;
  const width = root.clientWidth;
  if (!width) return null;

  const sections = [...root.children].filter((el) => el !== svg && !el.hasAttribute('data-trail-skip') && el.offsetHeight > 0);
  if (sections.length < 2) return null;

  const { start, heading } = underlineEnd(startAt, root);
  const knot = place(endAt, root);
  const end = [knot.left + knot.width / 2, knot.top + knot.height / 2];

  const column = sections.find((el) => el.classList.contains('td-wrap')) || sections[0];
  const edge = Math.max(9, column.offsetLeft + 4);
  const left = edge;
  const right = width - edge;

  // The first step keeps the underline's own direction, so the two meet as
  // one strand with no corner.
  const reach = right - start[0];
  const lead = clamp(reach / 4, 0, 1) * Math.min(40, reach / 3);
  const points = [start, [start[0] + heading[0] * lead, start[1] + heading[1] * lead]];
  if (reach > 220) {
    // Wide screen: hang slack across to the margin, then turn down it.
    const sag = clamp(reach / 22, 10, 30);
    points.push(
      [start[0] + reach * 0.3, start[1] + sag * 0.55],
      [start[0] + reach * 0.58, start[1] + sag],
      [right - 64, start[1] + sag * 0.7],
      [right - 12, start[1] + sag * 0.7 + 30],
      [right, start[1] + 96],
    );
  } else {
    points.push([right - 22, start[1] + 46], [right, start[1] + 96]);
  }

  let side = 'r';
  let y = start[1] + 96;
  /* A long straight run wanders a little, the way wool does. */
  const wander = (x, from, to) => {
    let n = 0;
    for (let at = from + 58; at < to - 34; at += 62) {
      n += 1;
      points.push([x + (n % 2 ? -2.6 : 2.6), at]);
    }
  };

  const gaps = [];
  for (let i = 0; i < sections.length - 1; i += 1) {
    const above = sections[i].offsetTop + sections[i].offsetHeight;
    const below = sections[i + 1].offsetTop;
    const middle = (above + below) / 2;
    if (middle > y + 60) gaps.push({ y: middle, room: below - above });
  }
  if (!gaps.length) return null;

  gaps.forEach((gap, index) => {
    const gy = gap.y + 3;
    const from = side === 'r' ? right : left;
    const to = side === 'r' ? left : right;
    const dir = to > from ? 1 : -1;
    const last = index === gaps.length - 1;
    const loop = index === 1 && gap.room >= 56 && !last;
    wander(from, y, gy - 52);
    points.push([from, gy - 52], [from + dir * 5, gy - 22], [from + dir * 30, gy - 3]);
    const stop = last ? end[0] - dir * 70 : to;
    const span = stop - from;
    // Fewer bends on the short last stretch, or they crowd into a kink.
    const steps = last ? Math.max(1, Math.round(Math.abs(span) / 90)) : Math.max(5, Math.round(Math.abs(span) / 150));
    for (let s = 1; s < steps; s += 1) {
      const x = from + (span * s) / steps;
      if (loop && s === Math.ceil(steps / 2)) {
        const top = gy - 30;
        points.push([x - dir * 16, gy + 2], [x + dir * 12, gy - 4], [x + dir * 17, top + 9], [x, top], [x - dir * 17, top + 9], [x - dir * 12, gy - 4], [x + dir * 16, gy + 2]);
      } else {
        points.push([x, gy + (s % 2 ? -1 : 1) * Math.min(8, gap.room / 6)]);
      }
    }
    if (last) {
      points.push([stop, gy + 6], [end[0] - dir * 30, end[1] - 24], end);
    } else {
      points.push([to - dir * 30, gy + 3], [to - dir * 5, gy + 22], [to, gy + 52]);
      y = gy + 52;
      side = side === 'r' ? 'l' : 'r';
    }
  });

  return { d: spline(points), width, height: root.scrollHeight };
}

/**
 * The yarn trail. A coral strand of wool leaves the headline's underline and
 * draws itself down the page as the reader scrolls, ending in the ball of
 * yarn. The strand is drawn whole (`YarnStrand`) and shown through a mask
 * whose one long dash slides along it.
 * It sits behind the cards, so it shows in the margins and the gaps.
 *
 * The page marks the start with `data-trail-start` and the end with
 * `data-trail-end`; without both there is no thread.
 */
function YarnTrail({ rootRef, layoutKey }) {
  const svgRef = useRef(null);
  const maskId = `td-thread-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  useEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg) return undefined;
    const reveal = svg.querySelector('.td-thread__reveal');
    const maskBox = svg.querySelector('mask');
    const strand = svg.querySelector('.yarn-strand');
    const tip = svg.querySelector('.td-thread__tip');
    const still = prefersReducedMotion();
    let samples = [];
    let total = 0;
    let drawn = 0;
    let target = 0;
    let wanted = 0;
    let frame = 0;
    let buildFrame = 0;
    // The underline draws itself first; the thread sets off from its end.
    let away = still;

    const paint = () => {
      const offset = Math.max(0, total - drawn);
      reveal.style.strokeDashoffset = offset;
      const done = total > 0 && drawn >= total - 2;
      if (total) {
        const point = reveal.getPointAtLength(drawn);
        tip.setAttribute('cx', point.x);
        tip.setAttribute('cy', point.y);
      }
      tip.style.opacity = !still && drawn > 6 && !done ? 1 : 0;
      root.querySelector('[data-trail-end]')?.classList.toggle('is-tied', done);
    };

    const step = () => {
      frame = 0;
      drawn += (target - drawn) * 0.13;
      if (Math.abs(target - drawn) < 0.6) drawn = target;
      paint();
      if (drawn !== target) frame = requestAnimationFrame(step);
    };

    const aim = (y) => {
      wanted = y;
      if (!total) return;
      if (still) {
        drawn = total;
        target = total;
        paint();
        return;
      }
      if (!away) return;
      let i = SAMPLES;
      while (i > 0 && samples[i][1] > y) i -= 1;
      target = samples[i][0];
      if (!frame && target !== drawn) frame = requestAnimationFrame(step);
    };

    const build = () => {
      buildFrame = 0;
      const path = route(root, svg);
      if (!path) {
        total = 0;
        svg.style.display = 'none';
        return;
      }
      svg.style.display = '';
      svg.setAttribute('width', path.width);
      svg.setAttribute('height', path.height);
      // The mask covers the whole page, a little past each edge for the shadow.
      maskBox.setAttribute('width', path.width + 40);
      maskBox.setAttribute('height', path.height + 40);
      setStrandPath(strand, path.d, reveal);
      total = reveal.getTotalLength();
      // One dash as long as the thread, and a gap as long: sliding it shows the thread up to a point.
      reveal.style.strokeDasharray = `${total} ${total}`;
      samples = Array.from({ length: SAMPLES + 1 }, (_, i) => {
        const length = (total * i) / SAMPLES;
        return [length, reveal.getPointAtLength(length).y];
      });
      drawn = Math.min(drawn, total);
      paint();
      aim(wanted);
    };

    const scheduleBuild = () => {
      if (!buildFrame) buildFrame = requestAnimationFrame(build);
    };

    const sizes = new ResizeObserver(scheduleBuild);
    sizes.observe(root);
    [...root.children].forEach((child) => { if (child !== svg) sizes.observe(child); });
    document.fonts?.ready.then(scheduleBuild);
    const stopScroll = onScrollFrame((viewport) => {
      // Near the foot of the page the eye line slides to the bottom of the
      // screen, so the thread can always reach the ball of yarn.
      const page = document.documentElement;
      const left = page.scrollHeight - window.scrollY - viewport;
      const eye = EYE_LINE + (1 - EYE_LINE) * (1 - clamp(left / (viewport * 0.5)));
      aim(viewport * eye - root.getBoundingClientRect().top);
    });
    build();
    const setOff = setTimeout(() => {
      away = true;
      aim(wanted);
    }, UNDERLINE_MS);

    return () => {
      clearTimeout(setOff);
      sizes.disconnect();
      stopScroll();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(buildFrame);
    };
  }, [rootRef, layoutKey]);

  return (
    <svg ref={svgRef} className="td-thread" data-trail-skip aria-hidden="true">
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="-20" y="-20" width="0" height="0">
          <path className="td-thread__reveal" />
        </mask>
      </defs>
      <YarnStrand mask={maskId} />
      <circle className="td-thread__tip" r="4.5" />
    </svg>
  );
}

export default YarnTrail;
