import { Link } from 'react-router-dom';
import Icon from './Icon';
import { PLANS, PLUS_PROMO_OPEN } from '../constants/premium';
import { bookPlusLine } from '../data/homepageCopy';
import { ROUTES } from '../routes';
import { interact } from '../utils/haptics';

/**
 * The baby book on Today: the page's one plum card, with the book's pink
 * cover and its serif "story voice" for the title.
 */
function BookPortal({ showTrial = false, onLocalPreview, isPlus = false }) {
  const onTap = () => interact('tap', 'light');

  return (
    <section className="td-wrap" aria-labelledby="td-portal-title">
      <div className="td-portal">
        <div className="td-portal__copy">
          <p className="td-portal__eyebrow">Baby book</p>
          <h2 id="td-portal-title" className="td-portal__title">A year you can hold.</h2>
          <p className="td-portal__text">
            Stories and photos, month by month. {bookPlusLine(isPlus)}
          </p>
          <Link to={ROUTES.babyBook} className="td-portal__btn" onClick={onTap}>
            Open the baby book
            <Icon name="arrow-right" size={18} weight="bold" />
          </Link>
          {showTrial && (
            <p className="td-portal__trial">
              {PLUS_PROMO_OPEN
                ? 'Plus features are open as a promo on this free visit. '
                : `Start your ${PLANS.premium.trialDays}-day Premium preview — no card required during early access. `}
              <Link to={ROUTES.signup} onClick={onTap}>Create free account</Link>
              {!PLUS_PROMO_OPEN && (
                <>
                  {' · '}
                  <button type="button" onClick={onLocalPreview}>Preview without an account</button>
                </>
              )}
            </p>
          )}
        </div>
        <div className="td-portal__book" aria-hidden="true">
          <span className="td-portal__page" />
          <span className="td-portal__cover">
            <Icon name="star" size={30} weight="fill" />
          </span>
        </div>
      </div>
    </section>
  );
}

export default BookPortal;
