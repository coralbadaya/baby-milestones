/**
 * Which key moves the journey, and when a key is not the journey's.
 *
 * → goes on, ← goes back, Escape leaves. A key belongs to something else when
 * the visitor is typing, is in a row of tabs or a slider (those use the
 * arrows themselves), or has a sheet open (the sheet owns every key; the
 * story reader turns its own pages and passes the journey on at its ends).
 */

/**
 * Where the key was pressed, read from the element that had focus.
 * @param {Element|null} target
 * @returns {{ inField: boolean, inArrowWidget: boolean, inDialog: boolean }}
 */
export function keyPlace(target) {
  const el = target && typeof target.closest === 'function' ? target : null;
  if (!el) return { inField: false, inArrowWidget: false, inDialog: false };
  const tag = (el.tagName || '').toLowerCase();
  const inField = tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(el.isContentEditable);
  const inArrowWidget = Boolean(el.closest('[role="tablist"], [role="slider"], [role="radiogroup"], [role="listbox"], [role="menu"], [data-no-swipe]'));
  const inDialog = Boolean(el.closest('[role="dialog"], [aria-modal="true"]'));
  return { inField, inArrowWidget, inDialog };
}

/**
 * @param {{ key: string, altKey?: boolean, ctrlKey?: boolean, metaKey?: boolean, shiftKey?: boolean, defaultPrevented?: boolean }} event
 * @param {{ inField?: boolean, inArrowWidget?: boolean, inDialog?: boolean, sheetOpen?: boolean }} place
 * @returns {'next'|'back'|'leave'|null}
 */
export function journeyKey(event, place = {}) {
  if (!event || event.defaultPrevented) return null;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;
  if (place.inField || place.inDialog || place.sheetOpen) return null;
  if (event.key === 'Escape') return 'leave';
  if (place.inArrowWidget) return null;
  if (event.key === 'ArrowRight') return 'next';
  if (event.key === 'ArrowLeft') return 'back';
  return null;
}

/** Is a sheet (or the phone's More menu) open over the page? */
export const sheetIsOpen = () => typeof document !== 'undefined'
  && Boolean(document.querySelector('.kid-backdrop, .more-backdrop'));
