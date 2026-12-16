import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import milestones from '../data/milestones';
import PageBreadcrumb from '../components/PageBreadcrumb';
import { usePageMeta } from '../utils/pageMeta';
import { getStaticMeta } from '../seo/routes';
import { interact } from '../utils/haptics';
import { ROUTES } from '../routes';

const YEARS = [
  { n: 1, label: 'First year', short: '0–1 yr', from: 1, to: 12 },
  { n: 2, label: 'Second year', short: '1–2 yrs', from: 13, to: 24 },
  { n: 3, label: 'Third year', short: '2–3 yrs', from: 25, to: 36 },
];

const yearOfMonth = (month) => YEARS.find((y) => month >= y.from && month <= y.to)?.n ?? 1;

/**
 * Every month at a glance (/milestones): a year switch, then one card per month
 * of the chosen year with the baby's month marked. The choice lives in ?year=
 * so Back and shared links keep it; with none, the baby's own year opens.
 * The other years stay in the page, hidden, so every month link is crawlable.
 */
function Milestones({ currentMonth }) {
  usePageMeta(getStaticMeta(ROUTES.milestones) || {});
  const [params, setParams] = useSearchParams();
  const tabRefs = useRef([]);

  const fromUrl = Number(params.get('year'));
  const active = YEARS.some((y) => y.n === fromUrl) ? fromUrl : yearOfMonth(currentMonth || 1);
  const nowYear = currentMonth ? yearOfMonth(currentMonth) : null;

  const choose = (n, focus = false) => {
    if (n === active) return;
    interact('tap', 'light');
    const next = new URLSearchParams(params);
    next.set('year', String(n));
    setParams(next, { replace: true, preventScrollReset: true });
    if (focus) tabRefs.current[n - 1]?.focus();
  };

  const onKeyDown = (e) => {
    const i = active - 1;
    let j = null;
    if (e.key === 'ArrowRight') j = (i + 1) % YEARS.length;
    else if (e.key === 'ArrowLeft') j = (i + YEARS.length - 1) % YEARS.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = YEARS.length - 1;
    if (j === null) return;
    e.preventDefault();
    choose(YEARS[j].n, true);
  };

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

        <div
          className="ms-years"
          role="tablist"
          aria-label="Age"
          style={{ '--ms-year-i': active - 1 }}
          onKeyDown={onKeyDown}
        >
          <span className="ms-years__thumb" aria-hidden="true" />
          {YEARS.map((year) => {
            const on = year.n === active;
            return (
              <button
                key={year.n}
                ref={(el) => { tabRefs.current[year.n - 1] = el; }}
                type="button"
                role="tab"
                id={`ms-tab-${year.n}`}
                aria-selected={on}
                aria-controls={`ms-panel-${year.n}`}
                tabIndex={on ? 0 : -1}
                className={`ms-years__btn${on ? ' is-active' : ''}`}
                onClick={() => choose(year.n)}
              >
                <span className="ms-years__label">{year.label}</span>
                <span className="ms-years__range">
                  {year.short}
                  {year.n === nowYear && <span className="ms-years__dot" title="Your baby is here" />}
                </span>
              </button>
            );
          })}
        </div>

        {YEARS.map((year) => (
          <section
            key={year.n}
            id={`ms-panel-${year.n}`}
            className="ms-year"
            role="tabpanel"
            aria-labelledby={`ms-tab-${year.n}`}
            hidden={year.n !== active}
          >
            <h2 className="ms-year__title">
              {year.label}
              <span className="ms-year__months">Months {year.from}–{year.to}</span>
            </h2>
            <ol className="ms-grid">
              {milestones.filter((m) => m.month >= year.from && m.month <= year.to).map((m, i) => {
                const isNow = m.month === currentMonth;
                return (
                  <li key={m.month} style={{ '--ms-i': i }}>
                    <Link
                      to={ROUTES.month(m.month)}
                      className={`ms-card${isNow ? ' is-now' : ''}`}
                      aria-current={isNow ? 'true' : undefined}
                      onClick={() => interact('tap', 'light')}
                    >
                      <span className="ms-card__top">
                        <span className="ms-card__month">Month {m.month}</span>
                        {isNow && <span className="ms-card__now">This month</span>}
                      </span>
                      <span className="ms-card__name">{m.title}</span>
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
