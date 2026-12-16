import { useEffect, useId, useRef } from 'react';
import { loopPoints, spline } from '../../utils/yarnPath';
import { prefersReducedMotion } from '../../utils/viewTransition';
import { setStrandPath } from '../../utils/yarnPath';
import YarnStrand from '../yarn/YarnStrand';

/** How long the thread takes to draw itself to a new stop. */
const DRAW_MS = 1150;
/** Room kept clear at the top of the screen for the header. */
const TOP = 72;
/** Space between the lit-up part and the dimmed page around it. */
const PAD = 10;

/** The first of the selectors that is on the page and has a size. */
function findTarget(selectors) {
  for (const selector of selectors || []) {
    const el = document.querySelector(selector);
    if (el && el.getClientRects().length && el.offsetWidth > 0) return el;
  }
  return null;
}

const ease = (t) => 1 - (1 - t) ** 3;

/**
 * The route from the ball in the journey bar up to the part of the page the
 * stop is about: it makes one loop at that part's corner, runs along its top
 * edge, and leaves by the right side of the screen, toward the next stop.
 */
function route(from, box, width) {
  const x0 = Math.max(26, box.left - PAD);
  const y0 = Math.max(TOP + 18, box.top - PAD);
  const x1 = Math.min(width - 26, box.right + PAD);
  const corner = [x0 + 4, y0];
  const lift = Math.min(90, Math.max(40, (from[1] - y0) / 3));
  const side = Math.min(36, Math.max(0, box.left - 40));
  const points = [
    from,
    [from[0] - 18, from[1] - lift * 0.6],
    // Up the margin beside the part where there is one, not across it.
    [Math.max(14, Math.min(from[0], corner[0] + 30) - 26 - side), (from[1] + y0) / 2],
    [Math.max(14, corner[0] - 14 - side), y0 + 40],
    ...loopPoints(corner, 1, 13),
    [corner[0] + (x1 - corner[0]) * 0.35, y0 - 6],
    [corner[0] + (x1 - corner[0]) * 0.7, y0 + 3],
    [x1 - 6, y0 - 4],
    [width + 40, y0 - 34],
  ];
  return spline(points);
}

/**
 * The journey's thread and the dim around the stop's part of the page. Drawn
 * on top of everything (even an open sheet), and never in the way of a tap.
 * It follows the part as the page scrolls. When the part is inside a sheet
 * the sheet already dims the page, so only the thread is drawn.
 *
 * `fromRef` is the ball the thread leaves from; `stopKey` changes at each new
 * stop, which draws the thread out again.
 */
function JourneyThread({ selectors, fromRef, stopKey }) {
  const svgRef = useRef(null);
  const raw = useId().replace(/[^a-zA-Z0-9]/g, '');
  const maskId = `jt-reveal-${raw}`;
  const holeId = `jt-hole-${raw}`;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const strand = svg.querySelector('.yarn-strand');
    const reveal = svg.querySelector('.journey-thread__reveal');
    const hole = svg.querySelector('.journey-thread__hole');
    const dim = svg.querySelector('.journey-thread__dim');
    const still = prefersReducedMotion();
    const began = performance.now();
    let frame = 0;
    let last = '';
    let scrolled = false;

    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      const target = findTarget(selectors);
      const ball = fromRef.current;
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (!target || !ball) {
        svg.classList.remove('is-on');
        return;
      }

      // Bring the part into view once, a quarter of the way down the screen.
      if (!scrolled) {
        scrolled = true;
        const rect = target.getBoundingClientRect();
        const inSheet = Boolean(target.closest('[role="dialog"]'));
        const bar = ball.closest('.journey-bar')?.getBoundingClientRect();
        const floor = bar && bar.top > height / 2 ? bar.top : height;
        if (!inSheet && (rect.top < TOP || rect.top > floor - 120)) {
          window.scrollTo({ top: window.scrollY + rect.top - Math.max(TOP + 24, height * 0.22), behavior: still ? 'auto' : 'smooth' });
        }
      }

      const box = target.getBoundingClientRect();
      const from = ball.getBoundingClientRect();
      const start = [from.left + from.width / 2, from.top + from.height / 2];
      const inSheet = Boolean(target.closest('[role="dialog"]'));
      const progress = still ? 1 : ease(Math.min(1, (now - began) / DRAW_MS));
      const key = `${Math.round(box.left)},${Math.round(box.top)},${Math.round(box.width)},${Math.round(box.height)},${Math.round(start[0])},${Math.round(start[1])},${width},${height},${progress.toFixed(3)},${inSheet}`;
      if (key === last) return;
      last = key;

      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.classList.add('is-on');
      svg.classList.toggle('is-in-sheet', inSheet);
      const d = route(start, box, width);
      setStrandPath(strand, d, reveal);
      const total = reveal.getTotalLength();
      reveal.style.strokeDasharray = `${total} ${total}`;
      reveal.style.strokeDashoffset = String(total * (1 - progress));

      const top = Math.max(-PAD, box.top - PAD);
      hole.setAttribute('x', String(box.left - PAD));
      hole.setAttribute('y', String(top));
      hole.setAttribute('width', String(box.width + PAD * 2));
      hole.setAttribute('height', String(Math.max(0, Math.min(box.bottom + PAD, height + PAD) - top)));
      dim.setAttribute('width', String(width));
      dim.setAttribute('height', String(height));
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // A new stop draws the thread again; the selectors belong to the stop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopKey]);

  return (
    <svg ref={svgRef} className="journey-thread" aria-hidden="true" focusable="false">
      <defs>
        <mask id={holeId} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
          <rect x="0" y="0" width="100%" height="100%" fill="#fff" />
          <rect className="journey-thread__hole" rx="26" ry="26" fill="#000" />
        </mask>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="-50" y="-50" width="10000" height="10000">
          <path className="journey-thread__reveal" />
        </mask>
      </defs>
      <rect className="journey-thread__dim" x="0" y="0" mask={`url(#${holeId})`} />
      <YarnStrand mask={maskId} />
    </svg>
  );
}

export default JourneyThread;
