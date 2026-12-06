import { useEffect, useState } from 'react';
import { getBookChapter } from '../../../data/bookChapters';
import { homePagerStartMonth } from '../../../utils/bookStoryMonth';
import Icon from '../../Icon';

function usePhoneLayout() {
  const [phone, setPhone] = useState(() => (
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : true
  ));

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = () => setPhone(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return phone;
}

function MonthCard({ chapter, currentMonth, onSelectMonth, showWrite }) {
  const isCurrent = currentMonth === chapter.month;
  const isPast = currentMonth && chapter.month < currentMonth;
  return (
    <button
      type="button"
      className={`baby-book-month-row baby-book-glass${isCurrent ? ' baby-book-month-row--current' : ''}${isPast ? ' baby-book-month-row--past' : ''}`}
      onClick={() => onSelectMonth(chapter.month)}
    >
      <span className="baby-book-month-row__num">Month {chapter.month}</span>
      <span className="baby-book-month-row__title">{chapter.title}</span>
      <span className="baby-book-month-row__caption">&ldquo;{chapter.caption}&rdquo;</span>
      {isCurrent && <span className="baby-book-month-row__badge">This month</span>}
      {showWrite && (
        <span className="baby-book-month-row__write">Write this month’s story</span>
      )}
    </button>
  );
}

function BookMonthList({ currentMonth, onSelectMonth }) {
  const months = Array.from({ length: 12 }, (_, i) => getBookChapter(i + 1));
  const phone = usePhoneLayout();
  const [page, setPage] = useState(() => homePagerStartMonth(currentMonth));

  useEffect(() => {
    setPage(homePagerStartMonth(currentMonth));
  }, [currentMonth]);

  const chapter = getBookChapter(page);

  return (
    <section className="baby-book-month-list" aria-labelledby="book-month-list-heading">
      <h2 id="book-month-list-heading" className="baby-book-month-list__heading">
        One page for each month
      </h2>
      <p className="baby-book-month-list__sub">Tap a month to write that month’s story.</p>

      {phone ? (
        <div className="baby-book-month-pager">
          <p className="baby-book-month-pager__count" aria-live="polite">
            Month {page} of 12
          </p>
          <MonthCard
            chapter={chapter}
            currentMonth={currentMonth}
            onSelectMonth={onSelectMonth}
            showWrite
          />
          <div className="baby-book-month-pager__nav">
            <button
              type="button"
              className="baby-book-month-pager__btn"
              onClick={() => setPage((n) => Math.max(1, n - 1))}
              disabled={page <= 1}
              aria-label="Previous month"
            >
              <Icon name="caret-left" size={22} />
              Previous
            </button>
            <button
              type="button"
              className="baby-book-month-pager__btn"
              onClick={() => setPage((n) => Math.min(12, n + 1))}
              disabled={page >= 12}
              aria-label="Next month"
            >
              Next
              <Icon name="caret-right" size={22} />
            </button>
          </div>
        </div>
      ) : (
        <ul className="baby-book-month-list__items">
          {months.map((item) => (
            <li key={item.month}>
              <MonthCard
                chapter={item}
                currentMonth={currentMonth}
                onSelectMonth={onSelectMonth}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default BookMonthList;
