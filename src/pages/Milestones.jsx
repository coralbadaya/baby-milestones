import { Link } from 'react-router-dom';
import milestones from '../data/milestones';
import PageBreadcrumb from '../components/PageBreadcrumb';
import { usePageMeta } from '../utils/pageMeta';
import { getStaticMeta } from '../seo/routes';
import { interact } from '../utils/haptics';
import { ROUTES } from '../routes';

const YEARS = [
  { label: 'First year', from: 1, to: 12 },
  { label: 'Second year', from: 13, to: 24 },
  { label: 'Third year', from: 25, to: 36 },
];

/**
 * Every month at a glance (/milestones): one card per month, grouped by year,
 * with the baby's month marked and how much of each month is ticked.
 * "View all milestones" lands here. Plan item P1-2.
 */
function Milestones({ currentMonth, checkedItems = {} }) {
  usePageMeta(getStaticMeta(ROUTES.milestones) || {});

  return (
    <div className="ms-page">
      <div className="ms-wrap">
        <PageBreadcrumb items={[{ name: 'Today', to: ROUTES.home }, { name: 'All milestones' }]} />
        <header className="ms-head">
          <p className="ms-eyebrow">Newborn to 3 years</p>
          <h1 className="ms-title">Baby milestones, month by month</h1>
          <p className="ms-sub">
            Each month lists what often shows up, as a range rather than a deadline. Open a month
            to tick what you have seen and find play ideas for it.
          </p>
        </header>

        {YEARS.map((year) => (
          <section key={year.label} className="ms-year" aria-labelledby={`ms-${year.from}`}>
            <h2 id={`ms-${year.from}`} className="ms-year__title">{year.label}</h2>
            <ol className="ms-grid">
              {milestones.filter((m) => m.month >= year.from && m.month <= year.to).map((m) => {
                const ids = [...m.physical, ...m.emotional].map((item) => item.id);
                const done = ids.filter((id) => checkedItems[id]).length;
                const isNow = m.month === currentMonth;
                return (
                  <li key={m.month}>
                    <Link
                      to={ROUTES.month(m.month)}
                      className={`ms-card${isNow ? ' is-now' : ''}${done && done === ids.length ? ' is-done' : ''}`}
                      aria-current={isNow ? 'true' : undefined}
                      onClick={() => interact('tap', 'light')}
                    >
                      <span className="ms-card__top">
                        <span className="ms-card__month">Month {m.month}</span>
                        {isNow && <span className="ms-card__now">This month</span>}
                      </span>
                      <span className="ms-card__name">{m.title}</span>
                      <span className="ms-card__progress" aria-label={`${done} of ${ids.length} ticked`}>
                        <span className="ms-card__bar"><span style={{ width: `${(done / ids.length) * 100}%` }} /></span>
                        <span className="ms-card__count">{done}/{ids.length}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

export default Milestones;
