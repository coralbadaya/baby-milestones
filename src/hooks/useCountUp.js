import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../utils/viewTransition';

/**
 * A number that rolls to `target` once `run` is true, and rolls on from where
 * it stands when the target changes. People who ask for less motion get the
 * number itself.
 */
export function useCountUp(target, { run = true, duration = 900 } = {}) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  const still = prefersReducedMotion();

  useEffect(() => {
    if (!run || still) return undefined;
    const start = from.current;
    if (start === target) return undefined;
    const began = performance.now();
    let frame = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - began) / duration);
      const eased = 1 - (1 - t) ** 3;
      const value = Math.round(start + (target - start) * eased);
      from.current = value;
      setShown(value);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, run, duration, still]);

  return still ? target : shown;
}

export default useCountUp;
