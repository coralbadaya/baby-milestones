import { useEffect, useRef } from 'react';
import { watchElement } from '../utils/scrollScenes';
import { prefersReducedMotion } from '../utils/viewTransition';

/**
 * Parallax for one element. Sets `--p` on it (0 to 1: how far it has travelled
 * through the screen) and leaves the movement to CSS. `onProgress` may set
 * more. Does nothing for people who ask for less motion, so every style that
 * reads `--p` needs a resting value: `var(--p, .5)`.
 */
export function useScrollScene(onProgress) {
  const ref = useRef(null);
  const latest = useRef(onProgress);

  useEffect(() => {
    latest.current = onProgress;
  });

  useEffect(() => {
    const element = ref.current;
    if (!element || prefersReducedMotion()) return undefined;
    return watchElement(element, (progress, rect, viewport) => {
      element.style.setProperty('--p', progress.toFixed(3));
      latest.current?.(progress, rect, viewport, element);
    });
  }, []);

  return ref;
}

export default useScrollScene;
