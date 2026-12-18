import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import SectionHeader from '../components/SectionHeader';
import TodayFocus from '../components/TodayFocus';
import TodayHero from '../components/TodayHero';
import CurrentMonthPanel from '../components/CurrentMonthPanel';
import ConversionBand from '../components/ConversionBand';
import WelcomeHero from '../components/WelcomeHero';
import HomeJobs from '../components/HomeJobs';
import BookPortal from '../components/BookPortal';
import TodayCommunity from '../components/home/TodayCommunity';
import Timeline from '../components/Timeline';
import MonthDial from '../components/home/MonthDial';
import Reveal from '../components/home/Reveal';
import TrailBand from '../components/home/TrailBand';
import TrailEnd from '../components/home/TrailEnd';
import YarnTrail from '../components/home/YarnTrail';
import { HOMEPAGE_COPY } from '../data/homepageCopy';
import { useAuth } from '../context/AuthContext';
import { hasStoredSession } from '../utils/supabaseClient';
import { useBabyIdentity } from '../hooks/useBabyIdentity';
import { ROUTES } from '../routes';
import { interact } from '../utils/haptics';
import { usePageMeta } from '../utils/pageMeta';

/** The greeting, and the part of the day that tints the page behind it. */
function getDaypart() {
  const hour = new Date().getHours();
  if (hour < 12) return { greeting: 'Good morning', key: 'morning' };
  if (hour < 17) return { greeting: 'Good afternoon', key: 'afternoon' };
  return { greeting: 'Good evening', key: 'evening' };
}

/** "Mia is 5 months old", or "Your baby is…" before they have a name. */
function formatAge(birthDate, name = '') {
  if (!birthDate) return null;
  const who = name.trim().split(/\s+/)[0];
  const birth = new Date(birthDate);
  const now = new Date();
  const months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  const days = now.getDate() - birth.getDate();
  const adjustedMonths = days < 0 ? months - 1 : months;

  if (adjustedMonths < 0) return `${who || 'Your baby'} hasn't arrived yet`;
  if (adjustedMonths === 0) return `${who || 'Your newborn'} is less than a month old`;
  if (adjustedMonths === 1) return `${who || 'Your baby'} is 1 month old`;
  if (adjustedMonths <= 36) return `${who || 'Your baby'} is ${adjustedMonths} months old`;
  const years = Math.floor(adjustedMonths / 12);
  const rem = adjustedMonths % 12;
  return `${who || 'Your child'} is ${years} year${years === 1 ? '' : 's'}${rem ? ` and ${rem} months` : ''} old`;
}

function Home({
  birthDate,
  setBirthDate,
  currentMonth,
  currentWeek,
  checkedItems,
  toggleCheck,
  onSelectMonth,
  vaccineScheduleType,
  vaccineRecords,
  customVaccines,
}) {
  const { user, loading } = useAuth();
  const { babyName, setBabyName } = useBabyIdentity();
  const childName = (babyName || '').trim();
  const isLoggedOut = !loading && !user;
  // While sign-in is still loading, decide from whether this browser holds a
  // session at all, so a first-time guest gets the welcome hero from the first
  // frame instead of the returning hero swapping out (a large layout shift).
  const probablyGuest = loading ? !hasStoredSession() : !user;
  const isWelcomeMode = probablyGuest && !birthDate;
  const showPersonalized = Boolean(birthDate && currentMonth);

  const rootRef = useRef(null);
  const daypart = getDaypart();

  // The backdrop belongs to the whole app; a returning visit tints it by the
  // time of day for as long as Today is open.
  const tint = isWelcomeMode ? null : daypart.key;
  useEffect(() => {
    if (!tint) return undefined;
    document.documentElement.dataset.daypart = tint;
    return () => { delete document.documentElement.dataset.daypart; };
  }, [tint]);

  usePageMeta({ homepage: true, path: ROUTES.home });

  const ageLine = birthDate ? formatAge(birthDate, childName) : null;
  const rangeStart = currentMonth ? Math.max(1, currentMonth - 2) : 1;
  const rangeEnd = currentMonth ? Math.min(36, currentMonth + 2) : 5;

  return (
    <div
      ref={rootRef}
      className={`home td${isWelcomeMode ? ' td--welcome' : ' td--today'}`}
    >
      <YarnTrail rootRef={rootRef} layoutKey={`${isWelcomeMode}-${showPersonalized}-${isLoggedOut}`} />

      {isWelcomeMode ? (
        <WelcomeHero
          birthDate={birthDate}
          setBirthDate={setBirthDate}
          babyName={childName}
          setBabyName={setBabyName}
        />
      ) : (
        <TodayHero
          greeting={daypart.greeting}
          title={ageLine || 'Welcome to Yarn Trails'}
          subtitle={ageLine
            ? "Here's what matters this week."
            : `Set ${childName ? `${childName.split(/\s+/)[0]}'s` : "your baby's"} birth date to personalize your journey.`}
          birthDate={birthDate}
          setBirthDate={setBirthDate}
          currentMonth={currentMonth}
          checkedItems={checkedItems}
          showAccountCta={isLoggedOut}
          childName={childName}
          setBabyName={setBabyName}
        />
      )}

      <HomeJobs compact={!isWelcomeMode} />

      {isWelcomeMode && <MonthDial />}

      <BookPortal />

      <TodayCommunity currentMonth={showPersonalized ? currentMonth : null} />

      {birthDate && (
        <Reveal as="section" className="td-wrap td-section td-journey">
          <SectionHeader
            id="timeline-collapsed-heading"
            eyebrow="Journey"
            title="Continue your journey"
            subtitle={`Your timeline around month ${currentMonth || 1}.`}
            linkTo={ROUTES.baby}
            linkLabel="View full timeline →"
          />
          <Timeline
            currentMonth={currentMonth}
            checkedItems={checkedItems}
            onSelectMonth={onSelectMonth}
            collapsed
            variant="carousel"
            hideHeading
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
          />
        </Reveal>
      )}

      {showPersonalized && (
        <Reveal as="section" className="td-wrap td-section" aria-labelledby="today-focus-heading">
          <SectionHeader
            id="today-focus-heading"
            eyebrow="Your week"
            title="This week's focus"
            subtitle="A tip, the schedule, your recovery, and play."
          />
          <TodayFocus
            birthDate={birthDate}
            currentMonth={currentMonth}
            currentWeek={currentWeek}
            vaccineScheduleType={vaccineScheduleType}
            vaccineRecords={vaccineRecords}
            customVaccines={customVaccines}
          />
        </Reveal>
      )}

      {/* A first visit tries any month on the dial above; everyone else gets their own list. */}
      {!isWelcomeMode && (
        <Reveal as="section" className="td-wrap td-section">
          <CurrentMonthPanel
            currentMonth={currentMonth}
            sampleMode={!showPersonalized}
            checkedItems={checkedItems}
            toggleCheck={toggleCheck}
            compact
          />
        </Reveal>
      )}

      {isWelcomeMode && <TrailBand />}

      {isWelcomeMode && (
        <section className="td-wrap td-section td-intro" aria-labelledby="welcome-intro-heading">
          <Reveal as="p" className="td-intro__lead">{HOMEPAGE_COPY.intro}</Reveal>
          <div className="td-intro__grid">
            {HOMEPAGE_COPY.sections.map((block, i) => (
              <Reveal as="article" key={block.heading} className="td-intro__block" index={i}>
                <h2 id={i === 0 ? 'welcome-intro-heading' : undefined}>{block.heading}</h2>
                {block.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </Reveal>
            ))}
          </div>
          <ul className="td-intro__links">
            {HOMEPAGE_COPY.links.map((link) => (
              <li key={link.to || link.href}>
                {link.href ? (
                  <a href={link.href} onClick={() => interact('tap', 'light')}>{link.label}</a>
                ) : (
                  <Link to={link.to} onClick={() => interact('tap', 'light')}>
                    {link.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {isLoggedOut && !isWelcomeMode && (
        <section className="td-wrap td-section">
          <ConversionBand
            className="td-cta"
            text="Save your progress across devices — milestones, memories, and routines in one place."
            primaryLabel="Create free account"
            primaryTo={ROUTES.signup}
          />
        </section>
      )}

      <TrailEnd welcome={isWelcomeMode} birthDate={birthDate} setBirthDate={setBirthDate} />
    </div>
  );
}

export default Home;
