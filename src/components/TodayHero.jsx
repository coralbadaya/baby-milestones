import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import BabyNameField from './BabyNameField';
import BirthDatePicker from './BirthDatePicker';
import Icon from './Icon';
import YarnUnderline from './home/YarnUnderline';
import { JOURNEY_MONTH_IMAGES, journeyStillSet, journeyStillSmall } from '../data/journeyMonthImages';
import milestones from '../data/milestones';
import { useCountUp } from '../hooks/useCountUp';
import { ROUTES } from '../routes';
import { interact } from '../utils/haptics';

const RING_SIZE = 76;
const RING_STROKE = 8;

function MonthRing({ checked, total }) {
  const radius = (RING_SIZE - RING_STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  // Draw the ring from empty once the card is on the page.
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const share = drawn && total ? checked / total : 0;
  const shown = useCountUp(checked);

  return (
    <span className="td-ring" aria-hidden="true">
      <svg width={RING_SIZE} height={RING_SIZE} viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}>
        <circle className="td-ring__track" cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={radius} strokeWidth={RING_STROKE} />
        <circle
          className="td-ring__fill"
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={radius}
          strokeWidth={RING_STROKE}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - share)}
        />
      </svg>
      <span className="td-ring__count">
        <strong>{shown}</strong>/{total}
      </span>
    </span>
  );
}

/** "Mia is 5 months old" with the yarn under "5 months old". */
function AgeTitle({ text }) {
  const cut = text.indexOf(' is ');
  if (cut < 0) return text;
  return (
    <>
      {text.slice(0, cut + 4)}
      <YarnUnderline>{text.slice(cut + 4)}</YarnUnderline>
    </>
  );
}

/**
 * Returning-visit hero: the baby's age, then this month as one picture card.
 * The birth date is asked only until one is saved. After that it is edited
 * from the child in the header.
 */
function TodayHero({
  greeting,
  title,
  subtitle,
  birthDate,
  setBirthDate,
  currentMonth,
  checkedItems,
  showAccountCta,
  childName = '',
  setBabyName,
}) {
  const firstName = childName.split(/\s+/)[0];
  const monthData = currentMonth ? milestones.find((m) => m.month === currentMonth) : null;
  const ids = monthData ? [...monthData.physical, ...monthData.emotional].map((item) => item.id) : [];
  const checked = ids.filter((id) => checkedItems[id]).length;
  const showName = !childName;
  const showDob = !birthDate;
  const showMeta = showName || showDob || showAccountCta;
  const still = monthData ? journeyStillSmall(currentMonth) : null;

  return (
    <section className="td-wrap td-hero td-hero--today" aria-labelledby="today-hero-title">
      <div className="td-hero__copy">
        <p className="td-eyebrow">{greeting}</p>
        <h1 id="today-hero-title" className="td-hero__title td-hero__title--today">
          <AgeTitle text={title} />
        </h1>
        <p className="td-hero__sub">{subtitle}</p>
      </div>

      {showMeta && (
        <div className="td-hero__meta">
          {showName && <BabyNameField onSave={setBabyName} />}
          {showDob && (
            <div className="td-dob">
              <span id="today-birthdate-label" className="td-dob__label">
                {firstName ? `${firstName}'s birth date` : 'Baby’s birth date'}
              </span>
              <BirthDatePicker
                value={birthDate}
                onChange={setBirthDate}
                labelId="today-birthdate-label"
                variant="row"
                subjectName={firstName}
              />
            </div>
          )}

          {showAccountCta && (
            <Link
              to={ROUTES.signup}
              className="td-link"
              onClick={() => interact('tap', 'light')}
            >
              Create a free account to keep it
              <Icon name="arrow-right" size={18} weight="bold" />
            </Link>
          )}
        </div>
      )}

      {monthData && (
        <Link
          to={ROUTES.month(currentMonth)}
          className={`td-month${still ? ' td-month--photo' : ''}`}
          data-tilt
          onClick={() => interact('tap', 'light')}
        >
          {still && (
            <span className="td-month__photo">
              <img
                src={still}
                srcSet={journeyStillSet(currentMonth)}
                sizes="(min-width: 960px) 440px, 100vw"
                alt={JOURNEY_MONTH_IMAGES[currentMonth]?.alt || ''}
                width="640"
                height="480"
                decoding="async"
                fetchPriority="high"
              />
            </span>
          )}
          <span className="td-month__plate">
            <span className="td-month__top">
              <span className="td-month__copy">
                <span className="td-month__label">Month {currentMonth}</span>
                <span className="td-month__title">{monthData.title}</span>
              </span>
              <MonthRing checked={checked} total={ids.length} />
            </span>
            <span className="td-month__summary">{monthData.summary}</span>
            <span className="td-month__foot">
              <span>{checked} of {ids.length} checked</span>
              <span className="td-month__go">
                Open month
                <Icon name="arrow-right" size={16} weight="bold" />
              </span>
            </span>
          </span>
        </Link>
      )}
    </section>
  );
}

export default TodayHero;
