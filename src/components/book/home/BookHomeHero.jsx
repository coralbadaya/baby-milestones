import { babyFirstName } from '../../../utils/babyName';
import { ENTITLEMENT_LIMITS, PLUS_PROMO_OPEN } from '../../../constants/premium';
import { useEntitlements } from '../../../hooks/useEntitlements';

const MONTHS_IN_BOOK = 12;

/** "Maya’s first year", or "Your baby’s first year" until there is a name. */
function bookTitle(babyName) {
  const first = babyFirstName(babyName);
  if (!first || first === 'Your little one' || first === 'Your baby') return 'Your baby’s first year';
  return `${first}’s first year`;
}

/**
 * The book's one heading, and how much of the year has been started.
 * Progress is shown once there is something to count against: a birth date,
 * or a month that already holds a photo or a story.
 */
function BookHomeHero({ babyName, started = 0, showProgress = false }) {
  const { isPlus } = useEntitlements();
  const filled = Math.max(0, Math.min(MONTHS_IN_BOOK, started));

  return (
    <header className="baby-book-home-hero">
      <p className="baby-book-home-hero__eyebrow">Baby book</p>
      <h1 className="baby-book-home-hero__title">{bookTitle(babyName)}</h1>
      {showProgress && (
        <div className="baby-book-progress">
          <div
            className="baby-book-progress__track"
            role="progressbar"
            aria-label="Months started"
            aria-valuemin={0}
            aria-valuemax={MONTHS_IN_BOOK}
            aria-valuenow={filled}
          >
            <div className="baby-book-progress__bar" style={{ width: `${(filled / MONTHS_IN_BOOK) * 100}%` }} />
          </div>
          <p className="baby-book-progress__label">
            {filled} of {MONTHS_IN_BOOK} months started
          </p>
        </div>
      )}
      {!PLUS_PROMO_OPEN && !isPlus && (
        <p className="baby-book-home-hero__allowance">
          {`Basic includes ${ENTITLEMENT_LIMITS.storiesTotal} stories. Plus is the flipbook, your voice, HD photos, and export.`}
        </p>
      )}
    </header>
  );
}

export default BookHomeHero;
