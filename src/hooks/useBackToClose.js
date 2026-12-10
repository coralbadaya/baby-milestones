import { useEffect, useRef } from 'react';

/**
 * While something sits on top of the page (a sheet, a viewer), the phone's
 * Back button should close it, not leave the page. Each open layer adds one
 * history entry under the same address; Back removes the top layer only.
 *
 * Closing a layer any other way takes its entry away again, so Back never
 * needs pressing twice.
 */

/** Open layers, the top one last. */
const layers = [];
/** How many of the next Back events are our own tidy-up, not the person. */
let ownBacks = 0;
let listening = false;

function onPop() {
  if (ownBacks > 0) {
    ownBacks -= 1;
    return;
  }
  const top = layers.pop();
  if (!top) return;
  top.pushed = false;
  top.close();
}

function listen() {
  if (listening || typeof window === 'undefined') return;
  window.addEventListener('popstate', onPop);
  listening = true;
}

const isOurs = () => Boolean(window.history.state?.ytLayer);

export function useBackToClose(open, onClose) {
  const layer = useRef({ pushed: false, timer: null, close: () => {} });

  useEffect(() => {
    layer.current.close = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return undefined;
    const self = layer.current;
    listen();

    // StrictMode runs this effect twice; the second run cancels the first run's goodbye.
    if (self.timer) {
      clearTimeout(self.timer);
      self.timer = null;
    }
    if (!self.pushed) {
      window.history.pushState({ ...(window.history.state || {}), ytLayer: true }, '');
      self.pushed = true;
      layers.push(self);
    }

    return () => {
      self.timer = setTimeout(() => {
        self.timer = null;
        const at = layers.indexOf(self);
        if (at !== -1) layers.splice(at, 1);
        if (!self.pushed) return;
        self.pushed = false;
        // A link inside the layer may have moved on already; then the entry is not ours to remove.
        if (isOurs()) {
          ownBacks += 1;
          window.history.back();
        }
      }, 0);
    };
  }, [open]);
}

export default useBackToClose;
