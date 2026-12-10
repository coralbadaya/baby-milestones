import { useState } from 'react';
import { getBookChapter } from '../../../data/bookChapters';
import { monthSummary } from '../../../utils/bookProgress';
import Icon from '../../Icon';

/**
 * One month of the year: its photo when it has one, a tick when its story is
 * written, and "Now" on the month the baby is in.
 */
function MonthTile({ state, onSelectMonth }) {
  // A picture that will not load (an expired link, say) shows as a photo mark, not a broken image.
  const [failedThumb, setFailedThumb] = useState(null);
  const showThumb = state.thumb && failedThumb !== state.thumb;
  const chapter = getBookChapter(state.month);
  const spoken = `Month ${state.month}, ${chapter.title}. ${monthSummary(state)}${state.isCurrent ? '. This month' : ''}`;
  const className = [
    'baby-book-month-tile',
    'baby-book-glass',
    state.isCurrent ? 'baby-book-month-tile--current' : '',
    state.isFuture ? 'baby-book-month-tile--future' : '',
    state.started ? 'baby-book-month-tile--started' : '',
  ].filter(Boolean).join(' ');

  return (
    <button
      type="button"
      className={className}
      onClick={() => onSelectMonth(state.month)}
      aria-label={spoken}
    >
      <span className="baby-book-month-tile__picture" aria-hidden="true">
        {showThumb
          ? (
            <img
              src={state.thumb}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setFailedThumb(state.thumb)}
            />
          )
          : <Icon name={state.photoCount > 0 ? 'image' : 'plus'} size={18} />}
        {state.isCurrent && <span className="baby-book-month-tile__now">Now</span>}
        {state.hasStory && (
          <span className="baby-book-month-tile__story">
            <Icon name="check" size={12} />
          </span>
        )}
      </span>
      <span className="baby-book-month-tile__num" aria-hidden="true">Month {state.month}</span>
      <span className="baby-book-month-tile__title" aria-hidden="true">{chapter.title}</span>
    </button>
  );
}

/** The year as twelve months, each showing what it already holds. */
function BookMonthList({ states = [], onSelectMonth }) {
  const anyStory = states.some((state) => state.hasStory);

  return (
    <section className="baby-book-month-list" aria-labelledby="book-month-list-heading">
      <h2 id="book-month-list-heading" className="baby-book-month-list__heading">
        The year
      </h2>
      <p className="baby-book-month-list__sub">
        Tap a month to add its photos and its story.
        {anyStory && ' A tick means the story is written.'}
      </p>
      <ul className="baby-book-month-list__items">
        {states.map((state) => (
          <li key={state.month}>
            <MonthTile state={state} onSelectMonth={onSelectMonth} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default BookMonthList;
