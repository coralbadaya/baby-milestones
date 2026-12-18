import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useFamilyLetter } from '../../hooks/useFamilyLetter';
import { useVoiceProfiles } from '../../hooks/useVoiceProfiles';
import { familyMainAction, familyPeople } from '../../utils/familyLetter';
import { ROUTES } from '../../routes';
import { useBillingRegion } from '../../hooks/useBillingRegion';
import { formatPremiumRateLineForRegion } from '../../utils/premiumPricing';
import Icon from '../Icon';
import { PRINT_TIERS } from '../../data/printTiers';
import BookSheet from './BookSheet';
import FamilyCirclePanel from './FamilyCirclePanel';
import LetterCard from './FamilyLetter';
import GrandparentInviteFlow from './GrandparentInviteFlow';

function FamilyCircleTab({ birthDate }) {
  const { blessings } = useVoiceProfiles();
  // One copy of the letter for the card and its sheet.
  const letter = useFamilyLetter(birthDate);
  const { region } = useBillingRegion();
  const giftPrice = formatPremiumRateLineForRegion(region || 'IN').gift;
  const [inviteOpen, setInviteOpen] = useState(false);
  const people = familyPeople(blessings);
  const main = familyMainAction({
    people: people.length,
    messages: blessings.length,
    hasLetter: Boolean(letter.existing),
  });

  return (
    <div className="family">
      <FamilyCirclePanel
        people={people}
        blessings={blessings}
        main={main === 'invite'}
        onInvite={() => setInviteOpen(true)}
      />

      <LetterCard letter={letter} main={main === 'letter'} />

      <section className="family-keep" aria-labelledby="family-keep-heading">
        <h2 id="family-keep-heading" className="book-year__heading">Print and gift</h2>
        <ul className="family-keep__items">
          {PRINT_TIERS.map((tier) => (
            <li key={tier.id}>
              <Link to={ROUTES.babyBook} className="family-print baby-book-glass">
                <span className={`family-print__book family-print__book--${tier.id}`} aria-hidden="true">
                  <span className="family-print__spine" />
                </span>
                <span className="family-print__copy">
                  <span className="family-print__title">{tier.title}</span>
                  <span className="family-print__detail">{tier.detail}</span>
                  <span className="family-print__price">{tier.priceLabel}</span>
                </span>
              </Link>
            </li>
          ))}
          <li className="family-keep__wide">
            <Link to={ROUTES.premium} className="baby-book-door baby-book-glass">
              <span className="baby-book-tile baby-book-tile--gold" aria-hidden="true">
                <Icon name="gift" size={22} />
              </span>
              <span className="baby-book-door__copy">
                <span className="baby-book-door__title">Gift Plus to a grandparent</span>
                <span className="baby-book-door__desc">
                  {giftPrice} one-time. They can see the album and leave voice messages.
                </span>
              </span>
              <Icon name="caret-right" size={18} className="baby-book-door__go" />
            </Link>
          </li>
        </ul>
        <p className="book-home__note">Plus members save 20% on a printed album.</p>
      </section>

      {inviteOpen && (
        <BookSheet title="Invite someone" onClose={() => setInviteOpen(false)} size="wide">
          <GrandparentInviteFlow bare />
        </BookSheet>
      )}
    </div>
  );
}

export default FamilyCircleTab;
