import { useEffect } from 'react';
import { prefersReducedMotion } from '../utils/viewTransition';

/**
 * Cards marked `data-tilt` inside `rootRef` lean toward a mouse and carry a
 * soft light under it. One listener for the whole area. Touch screens and
 * people who ask for less motion get the plain card.
 */
export function useTiltArea(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return undefined;
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return undefined;

    let current = null;
    const rest = (card) => {
      card.classList.remove('is-tilting');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    };
    const onMove = (event) => {
      const card = event.target.closest?.('[data-tilt]');
      if (card !== current) {
        if (current) rest(current);
        current = card && root.contains(card) ? card : null;
      }
      if (!current) return;
      const box = current.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      current.style.setProperty('--ry', `${((x - 0.5) * 8).toFixed(2)}deg`);
      current.style.setProperty('--rx', `${((0.5 - y) * 6).toFixed(2)}deg`);
      current.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      current.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      current.classList.add('is-tilting');
    };
    const onLeave = () => {
      if (current) rest(current);
      current = null;
    };
    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave);
    return () => {
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
    };
  }, [rootRef]);
}

export default useTiltArea;
