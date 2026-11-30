import { createElement, lazy, useState } from 'react';

/**
 * A lazily loaded page that can also be loaded ahead of time (plan P1-13).
 *
 * React.lazy always shows its Suspense fallback on first render, even when the
 * code is already downloaded. For server rendering at build time, and for the
 * browser's first render over that HTML, the current page must render straight
 * away. `Page.preload()` loads the module; a page rendered after that uses it
 * directly. Each mounted page keeps the choice it started with, so a page in
 * use never remounts (and loses its state) when a later preload finishes.
 *
 * @param {() => Promise<{ default: import('react').ComponentType<any> }>} factory
 */
export function lazyPage(factory) {
  const Lazy = lazy(factory);
  let loadedModule = null;
  let pending = null;

  function Page(props) {
    const [mod] = useState(() => loadedModule);
    return createElement(mod ? mod.default : Lazy, props);
  }

  Page.preload = () => {
    if (loadedModule) return Promise.resolve(loadedModule);
    if (!pending) {
      pending = factory().then((m) => {
        loadedModule = m;
        return m;
      });
    }
    return pending;
  };

  return Page;
}

export default lazyPage;
