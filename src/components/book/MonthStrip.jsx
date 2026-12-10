import { useLayoutEffect, useRef } from 'react';
import { ROUTES } from '../../routes';
import { getBookChapter } from '../../data/bookChapters';
import { monthSummary } from '../../utils/bookProgress';
import BookLink from './BookLink';

/**
 * The twelve months in one row: tap any month, or swipe the row. The open
 * month is filled, the baby's month is ringed, and a month with a photo or a
 * story carries a dot.
 */
function MonthStrip({ month, states = [] }) {
  const listRef = useRef(null);
  const settled = useRef(false);

  // Keep the open month in the middle of the row.
  useLayoutEffect(() => {
    const list = listRef.current;
    const chip = list?.querySelector('[aria-current="page"]');
    if (!list || !chip) return;
    const left = chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({ left: Math.max(0, left), behavior: settled.current && !calm ? 'smooth' : 'auto' });
    settled.current = true;
  }, [month]);

  return (
    <nav className="book-strip" aria-label="Months of the first year">
      <ol ref={listRef} className="book-strip__list">
        {states.map((state) => {
          const open = state.month === month;
          const classes = [
            'book-strip__chip',
            open && 'book-strip__chip--open',
            state.isCurrent && 'book-strip__chip--now',
            state.isFuture && 'book-strip__chip--ahead',
          ].filter(Boolean).join(' ');
          return (
            <li key={state.month}>
              <BookLink
                to={ROUTES.babyBookStories(state.month)}
                replace
                className={classes}
                aria-current={open ? 'page' : undefined}
                aria-label={`Month ${state.month}, ${getBookChapter(state.month).title}. ${monthSummary(state)}${state.isCurrent ? '. This month' : ''}`}
              >
                <span className="book-strip__num">{state.month}</span>
                {state.started && <span className="book-strip__dot" aria-hidden="true" />}
              </BookLink>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default MonthStrip;
