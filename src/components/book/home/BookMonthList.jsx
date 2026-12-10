import { useState } from 'react';
import { getBookChapter } from '../../../data/bookChapters';
import { monthSummary } from '../../../utils/bookProgress';
import { monthPicture } from '../../../utils/bookSamples';
import { getMorphMonth } from '../../../utils/viewTransition';
import { ROUTES } from '../../../routes';
import Icon from '../../Icon';
import BookLink from '../BookLink';

/**
 * One month of the year, as a numbered tile. It shows the parent's photo when
 * the month has one. A month the baby has reached shows the sample picture,
 * marked "Sample", until then; a month still ahead shows its number alone.
 * The month the baby is in has a ring, and the word "Now" before its name.
 */
function MonthTile({ state, picture }) {
  // A picture that will not load (an expired link, say) falls back to the number.
  const [failed, setFailed] = useState(null);
  const shown = picture && failed !== picture.src ? picture : null;
  const chapter = getBookChapter(state.month);
  const spoken = [
    `Month ${state.month}, ${chapter.title}`,
    monthSummary(state),
    state.isCurrent ? 'This month' : '',
    shown?.sample ? 'Showing a sample picture' : '',
  ].filter(Boolean).join('. ');
  const className = [
    'book-tile',
    state.isCurrent && 'book-tile--now',
    state.isFuture && 'book-tile--ahead',
    shown && 'book-tile--picture',
    shown?.sample && 'book-tile--sample',
  ].filter(Boolean).join(' ');

  return (
    <BookLink
      to={ROUTES.babyBookStories(state.month)}
      fromHome
      morphMonth={state.month}
      className={className}
      aria-label={spoken}
    >
      <span
        className="book-tile__picture"
        data-month-picture={state.month}
        // Coming back from this month, its cover shrinks into this tile.
        style={getMorphMonth() === state.month ? { viewTransitionName: 'book-month' } : undefined}
        aria-hidden="true"
      >
        {shown && (
          <img
            src={shown.src}
            alt=""
            width="320"
            height="240"
            loading="lazy"
            decoding="async"
            onError={() => setFailed(shown.src)}
          />
        )}
        <span className="book-tile__num">{state.month}</span>
        {state.hasStory && (
          <span className="book-tile__story">
            <Icon name="check" size={12} weight="bold" />
          </span>
        )}
        {shown?.sample && <span className="book-tile__sample">Sample</span>}
      </span>
      <span className="book-tile__title" aria-hidden="true">
        {state.isCurrent && <span className="book-tile__now">Now</span>}
        {chapter.title}
      </span>
    </BookLink>
  );
}

/** The year as twelve numbered months, each showing what it already holds, and a key to its marks. */
function BookMonthList({ states = [], photos = [], currentMonth = null }) {
  const anyStory = states.some((state) => state.hasStory);
  const pictures = states.map((state) => monthPicture({ month: state.month, currentMonth, photos }));
  const anySample = pictures.some((picture) => picture?.sample);

  return (
    <section className="book-year" aria-labelledby="book-year-heading">
      <h2 id="book-year-heading" className="book-year__heading">The year</h2>
      <ul className="book-year__tiles">
        {states.map((state, index) => (
          <li key={state.month} style={{ '--i': index }}>
            <MonthTile state={state} picture={pictures[index]} />
          </li>
        ))}
      </ul>
      {(anySample || anyStory) && (
        <p className="book-year__legend">
          {anySample && (
            <span><span className="book-year__key book-year__key--sample">Sample</span> until you add your own photo</span>
          )}
          {anyStory && (
            <span>
              <span className="book-year__key book-year__key--story"><Icon name="check" size={10} weight="bold" /></span>
              {' '}story in your words
            </span>
          )}
        </p>
      )}
    </section>
  );
}

export default BookMonthList;
