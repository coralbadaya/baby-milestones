import { useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '../../routes';
import { ENTITLEMENT_LIMITS, PLUS_PROMO_OPEN } from '../../constants/premium';
import { bookMonthStates, bookNextStep } from '../../utils/bookProgress';
import { bookCoverPhoto, monthCover } from '../../utils/bookSamples';
import { useAuth } from '../../context/AuthContext';
import { useBabyIdentity } from '../../hooks/useBabyIdentity';
import { useBabyStories } from '../../hooks/useBabyStories';
import { useEntitlements } from '../../hooks/useEntitlements';
import Icon from '../Icon';
import BookCoverCard from './home/BookCoverCard';
import BookLink from './BookLink';
import BookMonthList from './home/BookMonthList';
import BookNextStep from './home/BookNextStep';

/** The other parts of the book. The Flipbook is the cover at the top of this page. */
const REST = [
  {
    id: 'ideas',
    title: 'Special pages',
    desc: 'Extra pages from your photos: an alphabet, a festival, a growth chart.',
    icon: 'sparkles',
    tone: 'gold',
  },
  {
    id: 'family',
    title: 'Family',
    desc: 'Voice messages from family, and a letter to open at 18.',
    icon: 'users',
    tone: 'rose',
  },
];

const SYNC_SAVED = 'Photos, stories, voice messages, and the letter are saved to this account. Edits you make inside the flipbook stay in this browser.';

/**
 * The book's home: the year itself, one next step, and the ways into the rest.
 * `currentMonth` is the baby's real month of life, or null with no birth date;
 * nothing here guesses an age.
 */
function BookHomeTab({ birthDate, babyName, currentMonth, photos = [], uploadPhoto }) {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const { setBirthDate } = useBabyIdentity();
  const { stories } = useBabyStories();
  const { isPlus } = useEntitlements();

  const states = useMemo(
    () => bookMonthStates({ photos, stories, currentMonth }),
    [photos, stories, currentMonth],
  );

  // The Flipbook is one tap away: fetch its code while Home sits idle, so it
  // opens at once. Not on a connection the parent has asked to save data on.
  useEffect(() => {
    if (navigator.connection?.saveData) return undefined;
    const fetchIt = () => { import('./FlipBookViewer').catch(() => {}); };
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(fetchIt, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(fetchIt, 2500);
    return () => clearTimeout(timer);
  }, []);

  const step = bookNextStep({ hasBirthDate: Boolean(birthDate), states, currentMonth });
  const stepState = step.month ? states.find((state) => state.month === step.month) : undefined;
  const ownPicture = (month) => {
    const own = monthCover(photos, month);
    return own ? { src: own.data_url } : null;
  };
  const bookCover = bookCoverPhoto(photos, currentMonth);
  const coverPicture = bookCover ? { src: bookCover.data_url } : null;
  const needsPlus = !PLUS_PROMO_OPEN && !isPlus;

  return (
    <div className="book-home">
      <BookCoverCard
        babyName={babyName}
        states={states}
        picture={coverPicture}
        // When the next step is already "Flip through the book", it is said once.
        showFlip={step.kind !== 'read'}
        plusTag={needsPlus}
      />

      <BookNextStep
        step={step}
        state={stepState}
        picture={step.month ? ownPicture(step.month) : null}
        babyName={babyName}
        birthDate={birthDate}
        onBirthDate={setBirthDate}
        uploadPhoto={uploadPhoto}
      />

      <BookMonthList states={states} photos={photos} currentMonth={currentMonth} />

      <section className="book-more" aria-labelledby="book-rest-heading">
        <h2 id="book-rest-heading" className="book-year__heading">More of the book</h2>
        <ul className="baby-book-doors book-more__doors">
          {REST.map((part) => (
            <li key={part.id}>
              <BookLink to={ROUTES.babyBookTab(part.id)} fromHome className="baby-book-door baby-book-glass">
                <span className={`baby-book-tile baby-book-tile--${part.tone}`} aria-hidden="true">
                  <Icon name={part.icon} size={22} />
                </span>
                <span className="baby-book-door__copy">
                  <span className="baby-book-door__title">{part.title}</span>
                  <span className="baby-book-door__desc">{part.desc}</span>
                </span>
                <Icon name="caret-right" size={18} className="baby-book-door__go" />
              </BookLink>
            </li>
          ))}
          {!authLoading && !user && (
            <li className="book-more__wide">
              <Link
                to={ROUTES.login}
                state={{ from: `${location.pathname}${location.search}` }}
                className="baby-book-door baby-book-glass"
              >
                <span className="baby-book-tile baby-book-tile--lilac" aria-hidden="true">
                  <Icon name="lock" size={22} />
                </span>
                <span className="baby-book-door__copy">
                  <span className="baby-book-door__title">Sign in to keep your book</span>
                  <span className="baby-book-door__desc">
                    Right now your photos stay in this browser. An account keeps them, and your stories, on every phone.
                  </span>
                </span>
                <Icon name="caret-right" size={18} className="baby-book-door__go" />
              </Link>
            </li>
          )}
        </ul>
      </section>

      {!authLoading && user && <p className="book-home__note">{SYNC_SAVED}</p>}
      {needsPlus && (
        <p className="book-home__note">
          {`Basic includes ${ENTITLEMENT_LIMITS.storiesTotal} stories. Plus adds the flipbook, your voice, HD photos, and export. `}
          <Link to={ROUTES.premium} className="baby-book-studio__link">See Plus</Link>
        </p>
      )}
    </div>
  );
}

export default BookHomeTab;
