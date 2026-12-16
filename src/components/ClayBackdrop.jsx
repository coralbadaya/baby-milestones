import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { onScrollFrame } from '../utils/scrollScenes';
import { prefersReducedMotion } from '../utils/viewTransition';

/**
 * Balls of yarn that hang in the page's side margins on a wide screen.
 * `at` is where each rests, as a share of the screen's height; `rate` is how
 * far it climbs for each pixel scrolled, so nearer ones pass faster.
 */
const BALLS = [
  { tone: 'peach', side: 'right', at: 0.2, rate: 0.11, size: 1 },
  { tone: 'lilac', side: 'left', at: 0.52, rate: 0.07, size: 0.72 },
  { tone: 'butter', side: 'right', at: 0.8, rate: 0.16, size: 0.58 },
  { tone: 'mint', side: 'left', at: 1.08, rate: 0.13, size: 0.86 },
];

/* Wound one way, then wound across: two sets of strands, and a loose end. */
const WOUND = 'M2 19C14 11 30 7 46 11M1 26C13 18 31 14 47 18M2 33C14 25 31 21 47 25M4 40C16 32 32 28 46 32M10 46C20 39 33 35 44 39';
const CROSSED = 'M15 2C23 12 31 28 33 46M22 1C30 11 38 27 40 44M8 6C16 16 24 32 26 47';

function YarnBall({ tone }) {
  const id = `clay-ball-${tone}`;
  return (
    <svg viewBox="0 0 48 48">
      <defs>
        <radialGradient id={id} cx="34%" cy="28%" r="80%">
          <stop offset="0" stopColor="var(--ball-a)" />
          <stop offset="1" stopColor="var(--ball-b)" />
        </radialGradient>
        <radialGradient id={`${id}-shade`} cx="32%" cy="26%" r="78%">
          <stop offset=".55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".2" />
        </radialGradient>
        <clipPath id={`${id}-clip`}><circle cx="24" cy="24" r="21" /></clipPath>
      </defs>
      <path d="M40 37c7 2 4 9 11 8" fill="none" stroke="var(--ball-b)" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="24" cy="24" r="21" fill={`url(#${id})`} />
      <g clipPath={`url(#${id}-clip)`} fill="none" strokeLinecap="round">
        <path d={CROSSED} stroke="var(--ball-b)" strokeOpacity=".5" strokeWidth="1.5" />
        <path d={WOUND} stroke="var(--ball-line)" strokeOpacity=".85" strokeWidth="1.5" />
      </g>
      <circle cx="24" cy="24" r="21" fill={`url(#${id}-shade)`} />
      <ellipse cx="16" cy="13" rx="7" ry="4" fill="#fff" opacity=".3" transform="rotate(-32 16 13)" />
    </svg>
  );
}

/**
 * What every page sits on: warm paper, three slow fields of colour and, on a
 * wide screen, a few balls of yarn in the margins that drift past at their
 * own speeds as the page scrolls. It is fixed to the screen and painted under
 * the page, so a page shows it wherever it has no surface of its own.
 *
 * Home has the colour at full strength: its cards and photographs cover most
 * of it. Every other page sets words straight on the backdrop, so there it is
 * close to plain paper with only a trace of the fields.
 */
function ClayBackdrop() {
  const ref = useRef(null);
  const calm = useLocation().pathname !== '/';

  useEffect(() => {
    const root = ref.current;
    if (!root || prefersReducedMotion()) return undefined;
    const balls = [...root.querySelectorAll('.clay-bg__ball')];
    return onScrollFrame((viewport) => {
      if (!balls[0]?.offsetParent && balls[0]?.offsetWidth === 0) return;
      const lap = viewport * 1.5;
      balls.forEach((ball, index) => {
        const { at, rate } = BALLS[index];
        // Each ball climbs as the page goes down and comes round again from
        // below; the jump happens off screen.
        const travelled = (window.scrollY * rate) % lap;
        const y = ((at * viewport - travelled + lap * 2 + viewport * 0.25) % lap) - viewport * 0.25;
        ball.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      });
    });
  }, []);

  return (
    <div ref={ref} className={`clay-bg${calm ? ' clay-bg--calm' : ''}`} aria-hidden="true">
      <i />
      <i />
      <i />
      {BALLS.map((ball) => (
        <span
          key={ball.tone}
          className={`clay-bg__ball clay-bg__ball--${ball.tone} clay-bg__ball--${ball.side}`}
          style={{ '--ball-size': ball.size, top: 0, transform: `translate3d(0, ${ball.at * 100}vh, 0)` }}
        >
          <YarnBall tone={ball.tone} />
        </span>
      ))}
    </div>
  );
}

export default ClayBackdrop;
