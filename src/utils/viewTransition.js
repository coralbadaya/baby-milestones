/**
 * Screen-to-screen transitions inside the baby book.
 *
 * The browser's View Transitions take a picture of the old screen, wait for
 * the new one, and animate between them. React renders a navigation a moment
 * after it is asked for, so the new screen says when it is in place
 * (`routeRendered`). Browsers without the feature, and people who ask for
 * less motion, simply get the new screen.
 */

const SAFETY_MS = 450;

let settle = null;
/** The month whose Home tile and month cover are the same picture, for the morph. */
let morphMonth = null;

export const getMorphMonth = () => morphMonth;
export function setMorphMonth(month) {
  morphMonth = month ?? null;
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export function canTransition() {
  return typeof document !== 'undefined'
    && typeof document.startViewTransition === 'function'
    && !prefersReducedMotion();
}

/** Run a navigation inside a transition when the browser can show one. */
export function startRouteTransition(run) {
  if (!canTransition()) {
    run();
    return;
  }
  document.startViewTransition(() => new Promise((resolve) => {
    const done = () => {
      if (settle === done) settle = null;
      resolve();
    };
    settle = done;
    run();
    setTimeout(done, SAFETY_MS);
  }));
}

/** Called by the screen once it has rendered the new address. */
export function routeRendered() {
  settle?.();
}
