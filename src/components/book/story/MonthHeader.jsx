import { getBookChapter } from '../../../data/bookChapters';
import { bookAge } from '../../../utils/bookProgress';
import Icon from '../../Icon';

/**
 * The top of a month's screen: which month it is, said once, and the way to
 * the months either side. "This month" shows only when the baby's real age
 * says so; with no birth date no month is marked.
 */
function MonthHeader({ month = 6, currentMonth, onMonthChange }) {
  const chapter = getBookChapter(month);
  const isCurrent = bookAge(currentMonth) === month;

  return (
    <header className="baby-book-month-head">
      <p className="baby-book-month-head__eyebrow">
        Month {month}{isCurrent ? ' · This month' : ''}
      </p>
      <h1 className="baby-book-shell__title">{chapter.title}</h1>
      <p className="baby-book-month-head__caption">&ldquo;{chapter.caption}&rdquo;</p>
      {onMonthChange && (
        <nav className="baby-book-month-nav" aria-label="Other months">
          {month > 1 ? (
            <button
              type="button"
              className="baby-book-month-nav__btn"
              onClick={() => onMonthChange(month - 1)}
            >
              <Icon name="caret-left" size={18} />
              Month {month - 1}
            </button>
          ) : <span />}
          {month < 12 ? (
            <button
              type="button"
              className="baby-book-month-nav__btn"
              onClick={() => onMonthChange(month + 1)}
            >
              Month {month + 1}
              <Icon name="caret-right" size={18} />
            </button>
          ) : <span />}
        </nav>
      )}
    </header>
  );
}

export default MonthHeader;
