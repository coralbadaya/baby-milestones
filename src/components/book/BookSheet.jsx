import { useId } from 'react';
import Icon from '../Icon';
import Sheet from '../Sheet';

/**
 * A sheet in the baby book's colours: a title, a close button, a body that
 * scrolls, and an optional row of actions that stays in reach at the bottom.
 */
function BookSheet({ title, onClose, children, footer = null, size = '', className = '' }) {
  const titleId = useId();

  return (
    <Sheet
      titleId={titleId}
      onClose={onClose}
      scope="book-scope"
      size={size}
      className={`book-sheet${className ? ` ${className}` : ''}`}
    >
      <header className="book-sheet__head">
        <h2 id={titleId} className="book-sheet__title">{title}</h2>
        <button type="button" className="sheet__close book-sheet__close" onClick={onClose} aria-label="Close">
          <Icon name="close" size={18} weight="bold" />
        </button>
      </header>
      <div className="book-sheet__body">{children}</div>
      {footer && <footer className="book-sheet__foot">{footer}</footer>}
    </Sheet>
  );
}

export default BookSheet;
