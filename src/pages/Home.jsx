import { Link } from 'react-router-dom';
import SectionHeader from '../components/SectionHeader';
import TodayFocus from '../components/TodayFocus';
import TodayHero from '../components/TodayHero';
import CurrentMonthPanel from '../components/CurrentMonthPanel';
import ConversionBand from '../components/ConversionBand';
import WelcomeHero from '../components/WelcomeHero';
import HomeJobs from '../components/HomeJobs';
import BookPortal from '../components/BookPortal';
import Timeline from '../components/Timeline';
import { HOMEPAGE_COPY } from '../data/homepageCopy';
import { useAuth } from '../context/AuthContext';
import { hasStoredSession } from '../utils/supabaseClient';
import { useBabyIdentity } from '../hooks/useBabyIdentity';
import { ROUTES } from '../routes';
import { interact } from '../utils/haptics';
import { usePageMeta } from '../utils/pageMeta';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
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
  const { user, loading, startLocalTrial, isPlus } = useAuth();
  const { babyName, setBabyName } = useBabyIdentity();
  const childName = (babyName || '').trim();
  const isLoggedOut = !loading && !user;
  // While sign-in is still loading, decide from whether this browser holds a
  // session at all, so a first-time guest gets the welcome hero from the first
  // frame instead of the returning hero swapping out (a large layout shift).
  const probablyGuest = loading ? !hasStoredSession() : !user;
  const isWelcomeMode = probablyGuest && !birthDate;
  const showPersonalized = Boolean(birthDate && currentMonth);

  usePageMeta({ homepage: true, path: ROUTES.home });

  const onLocalPreview = () => {
    interact('tap', 'light');
    startLocalTrial();
  };

  const ageLine = birthDate ? formatAge(birthDate, childName) : null;
  const rangeStart = currentMonth ? Math.max(1, currentMonth - 2) : 1;
  const rangeEnd = currentMonth ? Math.min(36, currentMonth + 2) : 5;

  return (
    <div className={`home td${isWelcomeMode ? ' td--welcome' : ''}`}>
      {isWelcomeMode ? (
        <WelcomeHero
          birthDate={birthDate}
          setBirthDate={setBirthDate}
          babyName={childName}
          setBabyName={setBabyName}
        />
      ) : (
        <TodayHero
          greeting={getGreeting()}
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

      <HomeJobs compact={!isWelcomeMode} isPlus={isPlus} />

      {showPersonalized && (
        <section className="td-wrap td-section" aria-labelledby="today-focus-heading">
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
        </section>
      )}

      <section className="td-wrap td-section">
        <CurrentMonthPanel
          currentMonth={currentMonth}
          sampleMode={!showPersonalized}
          checkedItems={checkedItems}
          toggleCheck={toggleCheck}
          compact
        />
      </section>

      {isWelcomeMode && (
        <section className="td-wrap td-section td-intro" aria-labelledby="welcome-intro-heading">
          <p className="td-intro__lead">{HOMEPAGE_COPY.intro}</p>
          <div className="td-intro__grid">
            {HOMEPAGE_COPY.sections.map((block, i) => (
              <article key={block.heading} className="td-intro__block">
                <h2 id={i === 0 ? 'welcome-intro-heading' : undefined}>{block.heading}</h2>
                {block.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </article>
            ))}
          </div>
          <ul className="td-intro__links">
            {HOMEPAGE_COPY.links.map((link) => (
              <li key={link.to}>
                <Link to={link.to} onClick={() => interact('tap', 'light')}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <BookPortal showTrial={isLoggedOut} onLocalPreview={onLocalPreview} isPlus={isPlus} />

      {birthDate && (
        <section className="td-wrap td-section td-journey">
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
        </section>
      )}

      {isLoggedOut && !isWelcomeMode && (
        <section className="td-wrap td-section">
          <ConversionBand
            className="td-cta"
            text="Save your progress across devices — milestones, memories, and routines in one place."
            primaryLabel="Create free account"
            primaryTo={ROUTES.signup}
            secondaryLabel="Explore Premium"
            secondaryTo={ROUTES.premium}
          />
        </section>
      )}
    </div>
  );
}

export default Home;
