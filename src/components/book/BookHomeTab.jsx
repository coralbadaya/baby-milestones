import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../routes';
import { PLUS_PROMO_OPEN } from '../../constants/premium';
import { bookMonthStates, bookNextStep, bookStartedCount } from '../../utils/bookProgress';
import { useAuth } from '../../context/AuthContext';
import { useBabyIdentity } from '../../hooks/useBabyIdentity';
import { useBabyStories } from '../../hooks/useBabyStories';
import { useEntitlements } from '../../hooks/useEntitlements';
import Icon from '../Icon';
import BookHomeHero from './home/BookHomeHero';
import BookMonthList from './home/BookMonthList';
import BookNextStep from './home/BookNextStep';

/** The other parts of the book. With the months above, this is the book's only menu. */
const REST = [
  {
    id: 'book',
    title: 'Flipbook',
    desc: 'Turn the pages, make a video, or download a copy.',
    icon: 'books',
    tone: 'coral',
    plus: true,
  },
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
function BookHomeTab({ birthDate, babyName, currentMonth, photos = [], uploadPhoto, onOpenMonth }) {
  const { user, loading: authLoading } = useAuth();
  const { setBirthDate } = useBabyIdentity();
  const { stories } = useBabyStories();
  const { isPlus } = useEntitlements();

  const states = useMemo(
    () => bookMonthStates({ photos, stories, currentMonth }),
    [photos, stories, currentMonth],
  );
  const started = bookStartedCount(states);
  const step = bookNextStep({ hasBirthDate: Boolean(birthDate), states, currentMonth });
  const stepState = step.month ? states.find((state) => state.month === step.month) : undefined;

  return (
    <div className="baby-book-home">
      <BookHomeHero
        babyName={babyName}
        started={started}
        showProgress={Boolean(birthDate) || started > 0}
      />

      <BookNextStep
        step={step}
        state={stepState}
        babyName={babyName}
        birthDate={birthDate}
        onBirthDate={setBirthDate}
        uploadPhoto={uploadPhoto}
        onOpenMonth={onOpenMonth}
      />

      <BookMonthList states={states} onSelectMonth={onOpenMonth} />

      <section className="baby-book-rest" aria-labelledby="book-rest-heading">
        <h2 id="book-rest-heading" className="baby-book-month-list__heading">The rest of the book</h2>
        <ul className="baby-book-doors">
          {REST.map((part) => (
            <li key={part.id}>
              <Link to={ROUTES.babyBookTab(part.id)} className="baby-book-door baby-book-glass">
                <span className={`baby-book-tile baby-book-tile--${part.tone}`} aria-hidden="true">
                  <Icon name={part.icon} size={22} />
                </span>
                <span className="baby-book-door__copy">
                  <span className="baby-book-door__title">
                    {part.title}
                    {part.plus && !PLUS_PROMO_OPEN && !isPlus && (
                      <span className="baby-book-plus-tag">Plus</span>
                    )}
                  </span>
                  <span className="baby-book-door__desc">{part.desc}</span>
                </span>
                <Icon name="caret-right" size={18} className="baby-book-door__go" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {!authLoading && (
        <p className="baby-book-section-sub baby-book-home__sync">
          {user ? SYNC_SAVED : (
            <>
              <Link to={ROUTES.login} className="baby-book-studio__link">Sign in</Link>
              {' to keep photos, stories, and the letter on your account. Right now they stay in this browser.'}
            </>
          )}
        </p>
      )}
    </div>
  );
}

export default BookHomeTab;
