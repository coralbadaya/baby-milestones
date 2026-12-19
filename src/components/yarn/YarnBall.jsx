import { useId } from 'react';
import { twistPath } from '../../utils/yarnPath';
import { BALL, TAIL, YARN_TONES } from './yarnGeometry';
import '../../styles/yarn.css';

/** The loose end is as thick as this, in the ball's own 100 × 100 box. */
const TAIL_WIDTH = 4.4;
const TAIL_TWIST = twistPath(TAIL, { width: TAIL_WIDTH });
/** The photograph has a little room round the ball. */
const PHOTO = BALL.r * 2.24;

/**
 * A ball of wool: a photograph of a real one, cut out and tinted to each
 * colour (`public/images/yarn/`, see docs/design-system-2026.md), with its
 * shadow on the page.
 *
 * Used by the thread's end on Today, the journey bar, and the balls in the
 * page margins, so every ball on the site is the same wool.
 *
 * `tone` is one of the colours in `YARN_TONES`. `tail` adds a loose end, drawn
 * as the same twisted strand as the thread (`YarnStrand`).
 */
function YarnBall({ tone = 'coral', tail = false, shadow = true, className = '' }) {
  const name = YARN_TONES[tone] ? tone : 'coral';
  const c = YARN_TONES[name];
  const id = `yb${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { cx, cy, r } = BALL;

  return (
    <svg className={`yarn-ball${className ? ` ${className}` : ''}`} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      {shadow && (
        <>
          <defs>
            <radialGradient id={`${id}-floor`}>
              <stop offset="0" stopColor={c.shadow} />
              <stop offset="1" stopColor={c.shadow} stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse className="yarn-ball__floor" cx={cx + 3} cy={cy + r + 2} rx={r * 0.8} ry={r * 0.15} fill={`url(#${id}-floor)`} />
        </>
      )}

      {tail && (
        <g className="yarn-ball__tail" fill="none" strokeLinecap="round">
          <path d={TAIL} stroke={c.dark} strokeWidth={TAIL_WIDTH - 0.6} />
          <path d={TAIL_TWIST} stroke={c.base} strokeWidth={TAIL_WIDTH * 0.47} />
          <path d={TAIL_TWIST} stroke={c.ply} strokeWidth={TAIL_WIDTH * 0.17} strokeOpacity=".6" transform="translate(-.4 -.5)" />
        </g>
      )}

      <image className="yarn-ball__photo" href={`/images/yarn/ball-${name}.webp`} x={cx - PHOTO / 2} y={cy - PHOTO / 2} width={PHOTO} height={PHOTO} />
    </svg>
  );
}

export default YarnBall;
