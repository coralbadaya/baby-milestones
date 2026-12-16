import { Link } from 'react-router-dom';
import BabyNameField from './BabyNameField';
import BirthDatePicker from './BirthDatePicker';
import Icon from './Icon';
import TrustStrip from './TrustStrip';
import HeroScenes from './home/HeroScenes';
import YarnUnderline from './home/YarnUnderline';
import { HOMEPAGE_COPY } from '../data/homepageCopy';
import { ROUTES } from '../routes';
import { interact } from '../utils/haptics';

/** The words in the headline that carry the yarn underline. The thread starts at its end. */
const HEADLINE_MARK = 'your baby.';

function Headline({ text }) {
  if (!text.endsWith(HEADLINE_MARK)) return text;
  return (
    <>
      {text.slice(0, -HEADLINE_MARK.length)}
      <YarnUnderline>{HEADLINE_MARK}</YarnUnderline>
    </>
  );
}

/**
 * First-visit hero: a banner of pictures with the headline on it, then one
 * action (the birth date), then trust.
 *
 * On a phone the headline sits on the photograph and the birth-date card
 * overlaps its lower edge, so the date button is on the first screen. From
 * 960px the words and the card take the left column and the pictures the right.
 */
function WelcomeHero({ birthDate, setBirthDate, babyName = '', setBabyName }) {
  return (
    <section className="td-wrap td-hero td-hero--welcome" aria-labelledby="welcome-hero-title">
      <div className="td-wh__banner">
        <HeroScenes />
        <div className="td-wh__head">
          <p className="td-chip">
            <span className="td-chip__dot" aria-hidden="true" />
            Free · Newborn to 3 years
          </p>
          <h1 id="welcome-hero-title" className="td-hero__title">
            <Headline text={HOMEPAGE_COPY.h1} />
          </h1>
          <p className="td-hero__sub">{HOMEPAGE_COPY.subtitle}</p>
        </div>
      </div>

      <div className="td-wh__body">
        <div className="td-start">
          {!babyName.trim() && <BabyNameField onSave={setBabyName} />}
          <p id="welcome-birthdate-label" className="td-start__label">Baby&apos;s birth date</p>
          <BirthDatePicker
            value={birthDate}
            onChange={setBirthDate}
            labelId="welcome-birthdate-label"
            variant="cta"
          />
          <p className="td-start__hint">A name is optional. The date opens this month on this phone.</p>
        </div>

        <Link
          to={ROUTES.signup}
          className="td-link"
          onClick={() => interact('tap', 'light')}
        >
          Create a free account to keep it
          <Icon name="arrow-right" size={18} weight="bold" />
        </Link>

        <TrustStrip className="td-trust" showPrivacyNote />
      </div>
    </section>
  );
}

export default WelcomeHero;
