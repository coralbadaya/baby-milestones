import { Link } from 'react-router-dom';
import milestones from '../data/milestones';
import { VACCINE_SCHEDULES, DEFAULT_CUSTOM_VACCINES } from '../data/vaccines';
import { formatPostpartumAge } from '../utils/momMilestones';
import { summarizeNextVaccines, getVaccineAgeMonths } from '../utils/vaccines';
import { interact } from '../utils/haptics';
import { ROUTES } from '../routes';
import Icon from './Icon';

/** Schedule months are ages: 1.5 is six weeks, 9 is nine months. */
function scheduleAgeLabel(month) {
  if (month === 0) return 'at birth';
  if (!Number.isInteger(month)) return `at ${Math.round(month * 4)} weeks`;
  return `at ${month} months`;
}

function listNames(items) {
  const names = [...new Set(items.map((item) => item.name))];
  if (names.length <= 2) return names.join(' and ');
  return `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;
}

function vaccineCard({ scheduleType, vaccineRecords, customVaccines, currentMonth }) {
  const schedule = VACCINE_SCHEDULES[scheduleType] ?? VACCINE_SCHEDULES.india;
  const vaccines = scheduleType === 'custom'
    ? (customVaccines?.length ? customVaccines : DEFAULT_CUSTOM_VACCINES)
    : schedule.items;
  const summary = summarizeNextVaccines(vaccines, vaccineRecords?.[scheduleType] ?? {}, currentMonth);
  const unlogged = summary.unlogged ? ' Earlier doses can be logged any time.' : '';

  if (summary.dueNow.length) {
    return {
      title: listNames(summary.dueNow),
      meta: `On the ${schedule.label} schedule around now.${unlogged}`,
    };
  }
  if (summary.next) {
    return {
      title: `Next: ${listNames(summary.next.items)}`,
      meta: `Commonly given ${scheduleAgeLabel(summary.next.month)} on the ${schedule.label} schedule.${unlogged}`,
    };
  }
  if (summary.complete) {
    return { title: 'Every dose is logged', meta: `Your ${schedule.label} schedule is complete.` };
  }
  return {
    title: 'Your vaccination log',
    meta: unlogged.trim() || `Follow the ${schedule.label} schedule and log each dose.`,
  };
}

function FocusCard({ to, tone, icon, label, title, meta, sentence = false }) {
  return (
    <Link
      to={to}
      className={`td-focus__card td-tone-${tone}${sentence ? ' td-focus__card--sentence' : ''}`}
      onClick={() => interact('tap', 'light')}
    >
      <span className="td-tile td-tile--on-tint">
        <Icon name={icon} size={24} />
      </span>
      <span className="td-focus__copy">
        <span className="td-focus__label">{label}</span>
        <span className="td-focus__title">{title}</span>
        <span className="td-focus__meta">{meta}</span>
      </span>
      <span className="td-focus__go" aria-hidden="true">
        <Icon name="arrow-right" size={16} weight="bold" />
      </span>
    </Link>
  );
}

/**
 * This week on Today: one tip, the vaccination schedule, the mother's
 * recovery, and play for the month.
 */
function TodayFocus({
  birthDate,
  currentMonth,
  currentWeek,
  vaccineScheduleType = 'india',
  vaccineRecords,
  customVaccines,
}) {
  const monthData = currentMonth ? milestones.find((m) => m.month === currentMonth) : null;
  const tip = monthData?.weeklyTips?.find((entry) => entry.week === currentWeek) ?? monthData?.weeklyTips?.[0];
  const postpartum = birthDate ? formatPostpartumAge(birthDate) : null;
  const vaccine = vaccineCard({
    scheduleType: vaccineScheduleType,
    vaccineRecords,
    customVaccines,
    // Vaccine windows use exact age (6 weeks = month 1.5), not the month page.
    currentMonth: getVaccineAgeMonths(birthDate),
  });
  const monthPath = currentMonth ? ROUTES.month(currentMonth) : ROUTES.baby;

  return (
    <div className="td-focus">
      {tip && (
        <FocusCard
          to={monthPath}
          tone="butter"
          icon="light-bulb"
          label="This week's tip"
          title={tip.tip}
          meta={`Week ${tip.week} of month ${currentMonth}`}
          sentence
        />
      )}
      <FocusCard
        to={ROUTES.vaccination}
        tone="mint"
        icon="syringe"
        label="Vaccination"
        title={vaccine.title}
        meta={vaccine.meta}
      />
      <FocusCard
        to={ROUTES.momCare}
        tone="rose"
        icon="heart"
        label="For you"
        title="Your recovery matters"
        meta={postpartum
          ? `You're ${postpartum}. Rest, hydration, and gentle movement.`
          : 'Postpartum timeline and self-care when you\'re ready.'}
      />
      <FocusCard
        to={`${monthPath}#diy`}
        tone="sky"
        icon="puzzle"
        label="DIY activities"
        title="Hands-on play for this month"
        meta={`Step-by-step guides with YouTube tutorials for month ${currentMonth}.`}
      />
    </div>
  );
}

export default TodayFocus;
