import { ENTITLEMENT_LIMITS, PLUS_PROMO_OPEN } from '../../../constants/premium';

function StoryQuotaChip({ isPlus, storiesRemaining }) {
  const allowance = ENTITLEMENT_LIMITS.storiesTotal;
  const label = PLUS_PROMO_OPEN
    ? 'Unlimited stories — promo'
    : isPlus
    ? 'Unlimited stories on Plus'
    : storiesRemaining === 0
      ? 'Free story used — upgrade for unlimited'
      : storiesRemaining === allowance
        ? `${allowance} free stories on a Basic account`
        : `${storiesRemaining} free ${storiesRemaining === 1 ? 'story' : 'stories'} left`;

  return (
    <span className={`baby-book-quota-chip${isPlus ? ' baby-book-quota-chip--plus' : ''}`}>
      {label}
    </span>
  );
}

export default StoryQuotaChip;
