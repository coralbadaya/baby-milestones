import { babyFirstName } from '../../../utils/babyName';
import { ENTITLEMENT_LIMITS, PLUS_PROMO_LINE, PLUS_PROMO_OPEN } from '../../../constants/premium';
import { useEntitlements } from '../../../hooks/useEntitlements';

function BookHomeHero({ babyName, currentMonth, memoryCount = 0 }) {
  const { isPlus } = useEntitlements();
  const first = babyFirstName(babyName);
  const yearLabel = currentMonth && currentMonth <= 12
    ? `${first}'s first year`
    : `${first}'s story`;

  return (
    <header className="baby-book-home-hero">
      <div>
        <p className="baby-book-home-hero__eyebrow">Memory Lane</p>
        <h1 className="baby-book-home-hero__title">{yearLabel}</h1>
      </div>
      {currentMonth && (
        <p className="baby-book-home-hero__stats">
          <span className="baby-book-home-hero__stat">Month {currentMonth}</span>
          <span className="baby-book-home-hero__stat baby-book-home-hero__stat--accent">
            {memoryCount} {memoryCount === 1 ? 'memory' : 'memories'}
          </span>
        </p>
      )}
      {(PLUS_PROMO_OPEN || !isPlus) && (
        <p className="baby-book-home-hero__allowance">
          {PLUS_PROMO_OPEN
            ? PLUS_PROMO_LINE
            : `Basic includes ${ENTITLEMENT_LIMITS.storiesTotal} stories. Plus is the full 3D book, your voice, HD photos, and export.`}
        </p>
      )}
    </header>
  );
}

export default BookHomeHero;
