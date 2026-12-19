import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { onScrollFrame } from '../utils/scrollScenes';
import { prefersReducedMotion } from '../utils/viewTransition';
import YarnBall from './yarn/YarnBall';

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

/** The margins have room for the balls from this width (clay.css). */
const WIDE = '(min-width: 1180px)';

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
  // The balls are photographs, so a narrow screen, which never shows them,
  // does not get them at all.
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const query = window.matchMedia?.(WIDE);
    if (!query) return undefined;
    const fit = () => setWide(query.matches);
    fit();
    query.addEventListener('change', fit);
    return () => query.removeEventListener('change', fit);
  }, []);

  useEffect(() => {
    const root = ref.current;
    if (!wide || !root || prefersReducedMotion()) return undefined;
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
  }, [wide]);

  return (
    <div ref={ref} className={`clay-bg${calm ? ' clay-bg--calm' : ''}`} aria-hidden="true">
      <i />
      <i />
      <i />
      {wide && BALLS.map((ball) => (
        <span
          key={ball.tone}
          className={`clay-bg__ball clay-bg__ball--${ball.tone} clay-bg__ball--${ball.side}`}
          style={{ '--ball-size': ball.size, top: 0, transform: `translate3d(0, ${ball.at * 100}vh, 0)` }}
        >
          {/* The span casts the ball's shadow (clay.css), so the ball draws none of its own. */}
          <YarnBall tone={ball.tone} shadow={false} tail />
        </span>
      ))}
    </div>
  );
}

export default ClayBackdrop;
