/**
 * Everything on a page that moves with scroll shares one listener and one
 * animation frame. A watcher runs at most once per frame, and only does work
 * while its element is near the screen.
 */

const watchers = new Set();
let queued = false;
let listening = false;

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function run() {
  queued = false;
  const viewport = window.innerHeight;
  watchers.forEach((fn) => fn(viewport));
}

/** Ask for one pass on the next frame (after a layout change, say). */
export function requestScrollFrame() {
  if (queued || typeof window === 'undefined') return;
  queued = true;
  requestAnimationFrame(run);
}

/**
 * Call `fn(viewportHeight)` once per frame while the page scrolls or resizes.
 * @returns {() => void} stop
 */
export function onScrollFrame(fn) {
  watchers.add(fn);
  if (!listening) {
    listening = true;
    window.addEventListener('scroll', requestScrollFrame, { passive: true });
    window.addEventListener('resize', requestScrollFrame, { passive: true });
  }
  requestScrollFrame();
  return () => {
    watchers.delete(fn);
    if (!watchers.size && listening) {
      listening = false;
      window.removeEventListener('scroll', requestScrollFrame);
      window.removeEventListener('resize', requestScrollFrame);
    }
  };
}

/**
 * Follow one element through the screen. `progress` is 0 as its top edge
 * reaches the bottom of the screen and 1 as its bottom edge leaves the top.
 * @param {Element} element
 * @param {(progress: number, rect: DOMRect, viewport: number) => void} onProgress
 * @returns {() => void} stop
 */
export function watchElement(element, onProgress) {
  let near = true;
  const observer = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    if (near) requestScrollFrame();
  }, { rootMargin: '25% 0px' });
  observer.observe(element);
  const stop = onScrollFrame((viewport) => {
    if (!near) return;
    const rect = element.getBoundingClientRect();
    onProgress(clamp((viewport - rect.top) / (viewport + rect.height)), rect, viewport);
  });
  return () => {
    observer.disconnect();
    stop();
  };
}
