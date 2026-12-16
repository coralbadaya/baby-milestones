import { Link } from 'react-router-dom';
import BirthDatePicker from '../BirthDatePicker';
import Reveal from './Reveal';
import JourneyOffer from './JourneyOffer';
import YarnKnot from './YarnKnot';
import { ROUTES } from '../../routes';
import { interact } from '../../utils/haptics';

/**
 * Where the thread ends: the ball of yarn, and under it the offer to follow
 * the thread on into the Album (`JourneyOffer`). On the welcome page the last
 * ask, a birth date, comes after.
 */
function TrailEnd({ welcome = false, birthDate, setBirthDate }) {
  if (!welcome) {
    return (
      <div className="td-wrap td-end td-end--quiet">
        <YarnKnot />
        <JourneyOffer />
      </div>
    );
  }

  return (
    <section className="td-wrap td-end" aria-labelledby="td-end-title">
      <YarnKnot />
      <JourneyOffer />
      <Reveal as="h2" id="td-end-title" className="td-end__title">Start with a birth date.</Reveal>
      <Reveal as="p" className="td-end__text" index={1}>Free on this phone. No account needed.</Reveal>
      <Reveal className="td-end__actions" index={2}>
        <p id="td-end-birthdate-label" className="sr-only">Baby&apos;s birth date</p>
        <BirthDatePicker
          value={birthDate}
          onChange={setBirthDate}
          labelId="td-end-birthdate-label"
          variant="cta"
        />
        <Link to={ROUTES.signup} className="td-end__alt" onClick={() => interact('tap', 'light')}>
          Create a free account
        </Link>
      </Reveal>
    </section>
  );
}

export default TrailEnd;
