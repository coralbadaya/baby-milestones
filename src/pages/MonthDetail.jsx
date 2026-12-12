import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import milestones from '../data/milestones';
import { getGuideBySlug } from '../data/guides';
import { interact, sounds } from '../utils/haptics';
import { useSwipe } from '../utils/gestures';
import DIYSection from '../components/DIYSection';
import CareSection from '../components/CareSection';
import PageSection from '../components/PageSection';
import Icon from '../components/Icon';
import StructuredData from '../components/StructuredData';
import ShareButton from '../components/community/ShareButton';
import { usePageMeta } from '../utils/pageMeta';
import { breadcrumbSchema } from '../utils/structuredData';
import { buildCanonicalUrl } from '../seo/urls';
import { trackEvent } from '../utils/analytics';
import { ROUTES } from '../routes';

function SectionHeading({ icon, children }) {
  return (
    <h2 className="section-heading-with-icon">
      <Icon name={icon} size={22} />
      <span>{children}</span>
    </h2>
  );
}

function MonthDetail({ month, checkedItems, toggleCheck, onBack, onNavigate, currentWeek }) {
  const data = milestones.find(m => m.month === month);
  const guide = getGuideBySlug(`${month}-month-old-milestones`);
  usePageMeta({
    title: data ? `Month ${month}: ${data.title}` : `Month ${month} Milestones`,
    description: data?.summary
      || `Developmental milestones, activities, and care for month ${month}.`,
    path: ROUTES.month(month),
  });
  const [showCelebration, setShowCelebration] = useState(false);
  const [justChecked, setJustChecked] = useState(null);

  const handleSwipeLeft = useCallback(() => {
    if (month < 36) {
      interact('swoosh', 'light');
      onNavigate(month + 1);
    }
  }, [month, onNavigate]);

  const handleSwipeRight = useCallback(() => {
    if (month > 1) {
      interact('swoosh', 'light');
      onNavigate(month - 1);
    }
  }, [month, onNavigate]);

  useSwipe(handleSwipeLeft, handleSwipeRight);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft' && month > 1) {
        interact('navigate', 'light');
        onNavigate(month - 1);
      } else if (e.key === 'ArrowRight' && month < 36) {
        interact('navigate', 'light');
        onNavigate(month + 1);
      } else if (e.key === 'Escape') {
        onBack();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [month, onNavigate, onBack]);

  if (!data) return null;

  const allIds = [...data.physical, ...data.emotional].map(i => i.id);
  const checkedCount = allIds.filter(id => checkedItems[id]).length;
  const allDone = checkedCount === allIds.length && allIds.length > 0;

  const handleCheck = (id) => {
    const wasChecked = checkedItems[id];
    toggleCheck(id);

    if (!wasChecked) {
      interact('check', 'success');
      setJustChecked(id);
      setTimeout(() => setJustChecked(null), 600);

      const newCount = checkedCount + 1;
      if (newCount === allIds.length) {
        setTimeout(() => {
          sounds.celebrate();
          setShowCelebration(true);
          setTimeout(() => setShowCelebration(false), 2500);
        }, 300);
      }
    } else {
      interact('uncheck', 'light');
    }
  };

  const handlePrint = () => {
    interact('tap', 'light');
    window.print();
  };

  return (
    <div className="month-detail fade-in">
      {showCelebration && (
        <div className="celebration-overlay">
          <div className="celebration-content">
            <Icon name="party" size={64} className="celebration-icon" />
            <h2>All Milestones Complete!</h2>
            <p>Month {data.month} fully achieved! Amazing progress!</p>
          </div>
        </div>
      )}

      <PageSection surface="white" width="wide" reveal={false} className="month-detail-section">
      <div className="month-header">
        <button className="back-btn" onClick={() => { interact('tap', 'light'); onBack(); }}>
          ← Timeline
        </button>
        <div className="month-num-big" aria-hidden="true">{data.month}</div>
        <h1>
          <span className="sr-only">Month {data.month}: </span>
          {data.title}
        </h1>
        <p>{data.summary}</p>
        <p className="month-related-links">
          <Link to={ROUTES.guide('baby-monthly-milestones')}>Baby monthly milestones</Link>
          {' · '}
          {guide ? (
            <>
              <Link to={ROUTES.guide(guide.slug)}>{guide.title}</Link>
              {' · '}
            </>
          ) : (
            <>
              <Link to={ROUTES.guides}>Milestone guides</Link>
              {' · '}
            </>
          )}
          <Link to={ROUTES.momCare}>Postpartum care</Link>
          {' · '}
          <Link to={ROUTES.sources}>Sources & citations</Link>
        </p>

        <div className="month-progress-inline">
          <div className="progress-bar-inline">
            <div className="progress-fill-inline" style={{ width: `${(checkedCount / allIds.length) * 100}%` }} />
          </div>
          <span className="progress-text-inline">{checkedCount}/{allIds.length} milestones</span>
        </div>

        <div className="month-header__share">
          <ShareButton
            className="share-block--family"
            label="Send this month"
            title={`Month ${data.month}: ${data.title}`}
            text={`Month ${data.month} with a baby — ${data.title}. What often shows up, without a deadline.`}
            url={buildCanonicalUrl(ROUTES.month(month))}
            campaign="month"
            onShare={(channel) => trackEvent('content_shared', {
              feature: channel,
              tab: 'month',
              month,
            })}
          />
        </div>
      </div>

      <nav className="month-nav" aria-label="Other months">
        <button type="button" disabled={month <= 1} onClick={() => { interact('navigate', 'light'); onNavigate(month - 1); }}>
          ← Previous
        </button>
        <button type="button" className="print-btn" onClick={handlePrint}>
          <Icon name="printer" size={14} /> Print
        </button>
        <button type="button" disabled={month >= 36} onClick={() => { interact('navigate', 'light'); onNavigate(month + 1); }}>
          Next →
        </button>
      </nav>

      <div id="milestones" className="section-grid">
        <div className="detail-section">
          <SectionHeading icon="flexed-bicep">Physical Milestones</SectionHeading>
          {data.physical.map((item) => (
            <div
              key={item.id}
              className={`milestone-item ${checkedItems[item.id] ? 'checked-item' : ''} ${justChecked === item.id ? 'just-checked' : ''}`}
            >
              <div
                className={`milestone-check ${checkedItems[item.id] ? 'checked' : ''}`}
                onClick={() => handleCheck(item.id)}
                role="checkbox"
                aria-checked={!!checkedItems[item.id]}
                aria-label={item.text}
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleCheck(item.id)}
              >
                {checkedItems[item.id] && <Icon name="check" size={14} />}
              </div>
              <div className="milestone-text">
                <p>{item.text}</p>
                <span className="tip"><Icon name="light-bulb" size={14} /> {item.tip}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="detail-section">
          <SectionHeading icon="brain">Emotional & Cognitive</SectionHeading>
          {data.emotional.map((item) => (
            <div
              key={item.id}
              className={`milestone-item ${checkedItems[item.id] ? 'checked-item' : ''} ${justChecked === item.id ? 'just-checked' : ''}`}
            >
              <div
                className={`milestone-check ${checkedItems[item.id] ? 'checked' : ''}`}
                onClick={() => handleCheck(item.id)}
                role="checkbox"
                aria-checked={!!checkedItems[item.id]}
                aria-label={item.text}
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleCheck(item.id)}
              >
                {checkedItems[item.id] && <Icon name="check" size={14} />}
              </div>
              <div className="milestone-text">
                <p>{item.text}</p>
                <span className="tip"><Icon name="light-bulb" size={14} /> {item.tip}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="info-grid">
        <div className="info-card watch">
          <SectionHeading icon="warning">Watch For</SectionHeading>
          <ul>
            {data.watchFor.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="info-card pros">
          <SectionHeading icon="check-mark">The Good Stuff</SectionHeading>
          <ul>
            {data.pros.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="info-card cons">
          <SectionHeading icon="1f538">Challenges</SectionHeading>
          <ul>
            {data.cons.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
      </PageSection>

      <PageSection surface="sand" width="wide" reveal={false} className="month-detail-section">
      <DIYSection month={month} />
      </PageSection>

      <PageSection surface="ivory" width="wide" reveal={false} className="month-detail-section page-body--with-mobile-nav">
      <CareSection month={month} />

      <div className="weekly-tips">
        <SectionHeading icon="calendar">Weekly Tips</SectionHeading>
        <div className="tips-grid">
          {data.weeklyTips.map((tip, i) => (
            <div key={i} className={`tip-card ${currentWeek === tip.week && month === Math.ceil((new Date() - new Date(localStorage.getItem('babyBirthDate'))) / (1000 * 60 * 60 * 24 * 30.44)) ? 'active' : ''}`}>
              <div className="week-label">Week {tip.week}</div>
              <p>{tip.tip}</p>
            </div>
          ))}
        </div>
      </div>
      </PageSection>
      <StructuredData
        id={`month-breadcrumb-${data.month}`}
        data={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'My Baby', path: ROUTES.baby },
          { name: `Month ${data.month}`, path: ROUTES.month(data.month) },
        ])}
      />
    </div>
  );
}

export default MonthDetail;
