import { useId } from 'react';
import { BALL, BANDS, TAIL, YARN_TONES } from './yarnGeometry';
import '../../styles/yarn.css';

/**
 * A ball of wool drawn to look like the real thing: three bands of two-ply
 * strands wound across each other, shade between the strands, light from the
 * upper left, a soft rim of loose fibre, and its shadow on the page.
 *
 * Used by the thread's end on Today, the journey bar, and the balls in the
 * page margins, so every ball on the site is the same wool.
 *
 * `tone` is one of the colours in `YARN_TONES`. `tail` adds a loose end.
 * `fibre` adds the fuzzy rim and roughens the strands (an SVG filter; off for
 * very small balls, where it would only blur).
 */
function YarnBall({ tone = 'coral', tail = false, fibre = true, shadow = true, className = '' }) {
  const c = YARN_TONES[tone] || YARN_TONES.coral;
  const id = `yb${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { cx, cy, r } = BALL;
  const rough = fibre ? `url(#${id}-rough)` : undefined;

  const strand = (d, key) => (
    <g key={key}>
      <path d={d} stroke={c.dark} strokeWidth="4.6" />
      <path d={d} stroke={c.base} strokeWidth="3.5" />
      <path d={d} stroke={c.dark} strokeWidth="3.5" strokeDasharray=".8 2" strokeOpacity=".35" />
      <path d={d} stroke={c.ply} strokeWidth="1" strokeOpacity=".45" transform="translate(-.4 -.5)" />
    </g>
  );

  return (
    <svg className={`yarn-ball${className ? ` ${className}` : ''}`} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}-body`} cx="36%" cy="30%" r="78%">
          <stop offset="0" stopColor={c.light} />
          <stop offset=".55" stopColor={c.base} />
          <stop offset="1" stopColor={c.dark} />
        </radialGradient>
        {/* Light from the upper left, the far side in shade. */}
        <radialGradient id={`${id}-shade`} cx="36%" cy="30%" r="74%">
          <stop offset="0" stopColor="#fff" stopOpacity=".34" />
          <stop offset=".38" stopColor="#fff" stopOpacity="0" />
          <stop offset=".72" stopColor="#2a0a02" stopOpacity="0" />
          <stop offset="1" stopColor="#2a0a02" stopOpacity=".42" />
        </radialGradient>
        <radialGradient id={`${id}-floor`}>
          <stop offset="0" stopColor={c.shadow} />
          <stop offset="1" stopColor={c.shadow} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-ball`}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
        {BANDS.map((b, i) => b.lens && (
          <clipPath key={i} id={`${id}-lens${i}`}>
            <ellipse
              cx={cx + b.lens.dx}
              cy={cy + b.lens.dy}
              rx={b.lens.rx}
              ry={b.lens.ry}
              transform={`rotate(${b.lens.angle} ${cx + b.lens.dx} ${cy + b.lens.dy})`}
            />
          </clipPath>
        ))}
        {fibre && (
          <>
            <filter id={`${id}-rough`} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
            </filter>
            <filter id={`${id}-halo`} x="-20%" y="-20%" width="140%" height="140%">
              <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="3" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </>
        )}
      </defs>

      {shadow && <ellipse className="yarn-ball__floor" cx={cx + 3} cy={cy + r + 3} rx={r * 0.82} ry={r * 0.16} fill={`url(#${id}-floor)`} />}

      {tail && (
        <g className="yarn-ball__tail" fill="none" strokeLinecap="round">
          <path d={TAIL} stroke={c.dark} strokeWidth="5" />
          <path d={TAIL} stroke={c.base} strokeWidth="3.8" />
          <path d={TAIL} stroke={c.dark} strokeWidth="3.8" strokeDasharray=".8 2" strokeOpacity=".35" />
          <path d={TAIL} stroke={c.ply} strokeWidth="1" strokeOpacity=".45" transform="translate(-.4 -.5)" />
        </g>
      )}

      {fibre && (
        <circle
          className="yarn-ball__halo"
          cx={cx}
          cy={cy}
          r={r + 0.6}
          fill="none"
          stroke={c.base}
          strokeOpacity=".55"
          strokeWidth="2.4"
          filter={`url(#${id}-halo)`}
        />
      )}

      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-body)`} />

      <g className="yarn-ball__wound" clipPath={`url(#${id}-ball)`} fill="none" strokeLinecap="round" filter={rough}>
        {BANDS.map((b, i) => {
          const wound = strand(b.d, i);
          const turned = <g transform={`rotate(${b.angle} ${cx} ${cy})`}>{wound}</g>;
          return b.lens
            ? <g key={i} clipPath={`url(#${id}-lens${i})`}>{turned}</g>
            : <g key={i}>{turned}</g>;
        })}
      </g>

      <circle className="yarn-ball__shade" cx={cx} cy={cy} r={r} fill={`url(#${id}-shade)`} />
    </svg>
  );
}

export default YarnBall;
