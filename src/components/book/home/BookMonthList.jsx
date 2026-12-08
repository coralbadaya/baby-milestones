import { getBookChapter } from '../../../data/bookChapters';

function MonthCard({ chapter, currentMonth, onSelectMonth }) {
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
    </button>
  );
}

function BookMonthList({ currentMonth, onSelectMonth }) {
  const months = Array.from({ length: 12 }, (_, i) => getBookChapter(i + 1));

  return (
    <section className="baby-book-month-list" aria-labelledby="book-month-list-heading">
      <h2 id="book-month-list-heading" className="baby-book-month-list__heading">
        One page for each month
      </h2>
      <p className="baby-book-month-list__sub">Tap a month to write that month’s story.</p>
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
    </section>
  );
}

export default BookMonthList;
