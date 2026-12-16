import { useEffect, useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const positions = new Map();
const RESTORE_FOR_MS = 1500;

/**
 * Scroll like a native app (plan P1-4):
 *  - a new page opens at the top, or at its #section when the link names one;
 *  - Back and Forward return to where you were on that page, waiting for a
 *    lazily loaded page to grow tall enough first;
 *  - a link inside one page that only changes the address (a Community tab,
 *    an open recipe) passes `state: { keepScroll: true }` and stays put.
 * The browser's own restoration is turned off; it fights client-side routing.
 */
function ScrollManager() {
  const location = useLocation();
  const navType = useNavigationType();

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  }, []);

  // Remember where this page was scrolled to, for when someone comes back. Only
  // real scrolls count: on leaving, the next page's jump to the top would
  // otherwise be saved as this page's position.
  // A layout effect, so the old page's listener is gone before the next page
  // scrolls to the top (passive cleanups would run too late and save 0).
  useLayoutEffect(() => {
    const key = location.key;
    const save = () => positions.set(key, window.scrollY);
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [location.key]);

  useLayoutEffect(() => {
    let frame;
    let cancelled = false;
    const started = performance.now();
    const top = (y) => window.scrollTo({ top: y, left: 0, behavior: 'instant' });

    if (navType === 'POP' && positions.has(location.key)) {
      const target = positions.get(location.key);
      const tryRestore = () => {
        if (cancelled) return;
        const reachable = document.documentElement.scrollHeight - window.innerHeight >= target - 2;
        top(target);
        if (!reachable && performance.now() - started < RESTORE_FOR_MS) frame = requestAnimationFrame(tryRestore);
      };
      tryRestore();
    } else if (location.state?.keepScroll) {
      // Same page, new address: leave the reader where they are.
    } else if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1));
      const tryHash = () => {
        if (cancelled) return;
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ block: 'start' });
        else if (performance.now() - started < RESTORE_FOR_MS) frame = requestAnimationFrame(tryHash);
      };
      top(0);
      tryHash();
    } else {
      top(0);
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
    // Run once per visit to a location.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  return null;
}

export default ScrollManager;
