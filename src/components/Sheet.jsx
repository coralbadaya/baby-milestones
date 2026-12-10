import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useBackToClose } from '../hooks/useBackToClose';

/** Open sheets, the top one last: keys belong to the top sheet only. */
const stack = [];

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * One sheet for the whole product: it rises from the bottom on a phone and
 * sits in the middle of a wide screen. Escape, the backdrop and the phone's
 * Back button all close it; Tab stays inside; focus returns to what opened it.
 *
 * `scope` adds a class to the sheet so a feature's colours reach it, since a
 * sheet is drawn outside the page it belongs to.
 */
function Sheet({ titleId, label, onClose, children, className = '', scope = '', size = '' }) {
  const sheetRef = useRef(null);
  useBackToClose(true, onClose);

  useEffect(() => {
    const opener = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    const sheet = sheetRef.current;
    const first = sheet?.querySelector('[data-autofocus]')
      || sheet?.querySelector('input, button:not(.kid-sheet__close):not(.sheet__close)');
    (first || sheet)?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  // Focus can fall out of the sheet when the button that held it goes away
  // (a confirm replacing an action, say). Keys must still reach the top sheet.
  useEffect(() => {
    const self = sheetRef.current;
    stack.push(self);
    const onDocumentKey = (event) => {
      if (stack[stack.length - 1] !== self || self.contains(event.target)) return;
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'Tab') {
        event.preventDefault();
        (self.querySelector(FOCUSABLE) || self).focus();
      }
    };
    document.addEventListener('keydown', onDocumentKey);
    return () => {
      document.removeEventListener('keydown', onDocumentKey);
      const at = stack.indexOf(self);
      if (at !== -1) stack.splice(at, 1);
    };
  }, [onClose]);

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab' || !sheetRef.current) return;
    const focusable = [...sheetRef.current.querySelectorAll(FOCUSABLE)]
      .filter((el) => el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const classes = ['kid-sheet', size && `kid-sheet--${size}`, scope, className].filter(Boolean).join(' ');

  return createPortal(
    <div
      className={`kid-backdrop${size ? ` kid-backdrop--${size}` : ''}`}
      onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div
        ref={sheetRef}
        className={classes}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-label={titleId ? undefined : label}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <span className="kid-sheet__grabber" aria-hidden="true" />
        {children}
      </div>
    </div>,
    document.body,
  );
}

export default Sheet;
