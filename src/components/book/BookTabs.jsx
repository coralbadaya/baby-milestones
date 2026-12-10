import { useRef } from 'react';

/**
 * A row of tabs with a pill that slides to the one picked. Arrow keys, Home
 * and End move between tabs, as a tab list should. Each tab can carry a hint
 * under its label (the choice made inside it, say), so a parent sees every
 * setting without opening each tab.
 *
 * The panels are the caller's: give each `id={`${idBase}-panel-${tab.id}`}`,
 * `role="tabpanel"` and `aria-labelledby={`${idBase}-tab-${tab.id}`}`.
 */
function BookTabs({ tabs, value, onChange, idBase, label, className = '' }) {
  const listRef = useRef(null);
  const index = Math.max(0, tabs.findIndex((tab) => tab.id === value));

  const moveTo = (next) => {
    const tab = tabs[(next + tabs.length) % tabs.length];
    onChange(tab.id);
    listRef.current?.querySelector(`#${CSS.escape(`${idBase}-tab-${tab.id}`)}`)?.focus();
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') moveTo(index + 1);
    else if (event.key === 'ArrowLeft') moveTo(index - 1);
    else if (event.key === 'Home') moveTo(0);
    else if (event.key === 'End') moveTo(tabs.length - 1);
    else return;
    event.preventDefault();
  };

  return (
    <div
      ref={listRef}
      className={`book-tabs${className ? ` ${className}` : ''}`}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      style={{ '--tab-count': tabs.length, '--tab-index': index }}
    >
      <span className="book-tabs__pill" aria-hidden="true" />
      {tabs.map((tab) => {
        const selected = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${idBase}-tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`${idBase}-panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            className={`book-tabs__tab${selected ? ' book-tabs__tab--on' : ''}`}
            onClick={() => onChange(tab.id)}
          >
            <span className="book-tabs__label">
              {tab.label}
              {tab.badge != null && <span className="book-tabs__badge">{tab.badge}</span>}
            </span>
            {tab.hint && <span className="book-tabs__hint">{tab.hint}</span>}
          </button>
        );
      })}
    </div>
  );
}

export default BookTabs;
