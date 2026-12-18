import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ROUTES } from '../../routes';
import { ENTITLEMENT_LIMITS, PLUS_PROMO_OPEN } from '../../constants/premium';
import { BOOK_HOME_VIEWS as VIEWS, bookHomeOpensOn, bookHomeViewParam, bookMonthStates, bookNextStep } from '../../utils/bookProgress';
import { bookCoverPhoto, monthCover } from '../../utils/bookSamples';
import { defaultBookStoryMonth } from '../../utils/bookStoryMonth';
import { useAuth } from '../../context/AuthContext';
import { useBabyIdentity } from '../../hooks/useBabyIdentity';
import { useBabyStories } from '../../hooks/useBabyStories';
import { useEntitlements } from '../../hooks/useEntitlements';
import { getProductPageFaqs } from '../../data/productPageFaqs';
import { faqSchema } from '../../utils/structuredData';
import GuideFaqSection from '../GuideFaqSection';
import HubSeoBanner from '../HubSeoBanner';
import Icon from '../Icon';
import StructuredData from '../StructuredData';
import BookCoverCard from './home/BookCoverCard';
import BookLink from './BookLink';
import BookTabs from './BookTabs';
import BookMonthList from './home/BookMonthList';
import BookNextStep from './home/BookNextStep';
import BookSteps from './home/BookSteps';
import LullabookPanel from './home/LullabookPanel';

/** The other parts of the book. The Flipbook is the cover at the top of this page. */
const REST = [
  {
    id: 'ideas',
    title: 'Special pages',
    desc: 'Extra pages from your photos: an alphabet, a festival, a growth chart.',
    icon: 'sparkles',
    tone: 'gold',
  },
  {
    id: 'family',
    title: 'Family',
    desc: 'Voice messages from family, and a letter to open at 18.',
    icon: 'users',
    tone: 'rose',
  },
];

const TABS_ID = 'book-home';

const SYNC_SAVED = 'Photos, stories, voice messages, and the letter are saved to this account. Edits you make inside the flipbook stay in this browser.';

/**
 * The book's home: the cover, one next step, then three tabs: Print (sends
 * the year to the book studio), the year's months, then the other parts of the
 * book. The tab with no ?view= is Print once the book has something in it;
 * a book with nothing in it yet opens on the months, which say how to begin.
 * The tab is kept in the address, replacing the entry, so Back still leaves
 * in one step.
 * `currentMonth` is the baby's real month of life, or null with no birth date;
 * nothing here guesses an age.
 */
function BookHomeTab({ birthDate, babyName, currentMonth, photos = [], photosLoading = false, uploadPhoto }) {
  const { user, loading: authLoading } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { setBirthDate, babyProfileId } = useBabyIdentity();
  const { stories, drafts, loading: storiesLoading } = useBabyStories();
  const { isPlus } = useEntitlements();

  const states = useMemo(
    () => bookMonthStates({ photos, stories: [...stories, ...drafts], currentMonth }),
    [photos, stories, drafts, currentMonth],
  );

  // Which tab opens when the address names none. Decided once the photos and
  // stories have loaded, and then kept: the tab must not change under a
  // parent's thumb when their first photo lands.
  const decided = bookHomeOpensOn({ loaded: !photosLoading && !storiesLoading, states });
  const [opensOn, setOpensOn] = useState(null);
  if (decided && opensOn === null) setOpensOn(decided);

  const asked = searchParams.get('view');
  const view = VIEWS.includes(asked) ? asked : opensOn;
  const setView = (next) => {
    if (next === view) return;
    const params = new URLSearchParams(searchParams);
    const named = bookHomeViewParam(next, opensOn);
    if (named) params.set('view', named);
    else params.delete('view');
    setSearchParams(params, { replace: true, state: location.state });
  };

  // A sideways swipe on a phone moves to the next or previous tab. A swipe
  // that starts inside something that scrolls sideways is that thing's own.
  const swipe = useRef(null);
  const onTouchStart = (event) => {
    if (event.target.closest('[data-no-swipe]')) {
      swipe.current = null;
      return;
    }
    const t = event.touches[0];
    swipe.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (event) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    const t = event.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    const at = VIEWS.indexOf(view);
    const next = VIEWS[at + (dx < 0 ? 1 : -1)];
    if (next) setView(next);
  };

  // The Flipbook is one tap away: fetch its code while Home sits idle, so it
  // opens at once. Not on a connection the parent has asked to save data on.
  useEffect(() => {
    if (navigator.connection?.saveData) return undefined;
    const fetchIt = () => { import('./FlipBookViewer').catch(() => {}); };
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(fetchIt, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(fetchIt, 2500);
    return () => clearTimeout(timer);
  }, []);

  const step = bookNextStep({ hasBirthDate: Boolean(birthDate), states, currentMonth });
  const stepState = step.month ? states.find((state) => state.month === step.month) : undefined;
  const ownPicture = (month) => {
    const own = monthCover(photos, month);
    return own ? { src: own.data_url } : null;
  };
  const bookCover = bookCoverPhoto(photos, currentMonth);
  const coverPicture = bookCover ? { src: bookCover.data_url } : null;
  const needsPlus = !PLUS_PROMO_OPEN && !isPlus;
  const startedCount = states.filter((state) => state.started).length;
  const workMonth = defaultBookStoryMonth(currentMonth);

  const albumFaq = getProductPageFaqs(ROUTES.babyBook);

  const tabs = [
    { id: 'print', label: 'Print', hint: 'Album studio' },
    { id: 'months', label: 'Months', hint: `${startedCount} of 12 started` },
    { id: 'more', label: 'More pages', hint: 'Special · Family' },
  ];
  const panelProps = (id) => ({
    role: 'tabpanel',
    id: `${TABS_ID}-panel-${id}`,
    'aria-labelledby': `${TABS_ID}-tab-${id}`,
    className: 'book-tab-panel book-home__panel',
  });

  return (
    <div className="book-home">
      <BookCoverCard
        babyName={babyName}
        states={states}
        picture={coverPicture}
        // When the next step is already "Flip through the book", it is said once.
        showFlip={step.kind !== 'read'}
        plusTag={needsPlus}
      />

      <BookNextStep
        step={step}
        state={stepState}
        picture={step.month ? ownPicture(step.month) : null}
        babyName={babyName}
        birthDate={birthDate}
        onBirthDate={setBirthDate}
        uploadPhoto={uploadPhoto}
      />

      <BookTabs
        tabs={tabs}
        // Until the book has loaded no tab is chosen; Print is shown as current so the row does not jump.
        value={view || 'print'}
        onChange={setView}
        idBase={TABS_ID}
        label="Your album"
        className="book-home__tabs"
      />

      <div className="book-home__panels" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {view === 'print' && (
          <div key="print" {...panelProps('print')}>
            <LullabookPanel
              user={user}
              authLoading={authLoading}
              babyName={babyName}
              birthDate={birthDate}
              babyProfileId={babyProfileId}
              photos={photos}
              stories={stories}
              drafts={drafts}
              onAddPhotos={() => setView('months')}
            />
          </div>
        )}

        {view === 'months' && (
          <div key="months" {...panelProps('months')}>
            <BookSteps states={states} month={workMonth} onPrint={() => setView('print')} />
            <BookMonthList states={states} photos={photos} currentMonth={currentMonth} />
          </div>
        )}

        {view === 'more' && (
          <div key="more" {...panelProps('more')}>
            <section className="book-more" aria-labelledby="book-rest-heading">
              <h2 id="book-rest-heading" className="sr-only">More of the album</h2>
              <ul className="baby-book-doors book-more__doors">
                {REST.map((part) => (
                  <li key={part.id}>
                    <BookLink to={ROUTES.babyBookTab(part.id)} fromHome className="baby-book-door baby-book-glass">
                      <span className={`baby-book-tile baby-book-tile--${part.tone}`} aria-hidden="true">
                        <Icon name={part.icon} size={22} />
                      </span>
                      <span className="baby-book-door__copy">
                        <span className="baby-book-door__title">{part.title}</span>
                        <span className="baby-book-door__desc">{part.desc}</span>
                      </span>
                      <Icon name="caret-right" size={18} className="baby-book-door__go" />
                    </BookLink>
                  </li>
                ))}
                {!authLoading && !user && (
                  <li className="book-more__wide">
                    <Link
                      to={ROUTES.login}
                      state={{ from: `${location.pathname}${location.search}` }}
                      className="baby-book-door baby-book-glass"
                    >
                      <span className="baby-book-tile baby-book-tile--lilac" aria-hidden="true">
                        <Icon name="lock" size={22} />
                      </span>
                      <span className="baby-book-door__copy">
                        <span className="baby-book-door__title">Sign in to keep your album</span>
                        <span className="baby-book-door__desc">
                          Right now your photos stay in this browser. An account keeps them, and your stories, on every phone.
                        </span>
                      </span>
                      <Icon name="caret-right" size={18} className="baby-book-door__go" />
                    </Link>
                  </li>
                )}
              </ul>
            </section>
          </div>
        )}

      </div>

      {/* What the Album is, in the same words search engines are given (src/data/hubSeoIntros.js, productPageFaqs.js). */}
      {albumFaq && (
        <section className="book-home__about" aria-label="About the Album">
          <HubSeoBanner pathname={ROUTES.babyBook} />
          <GuideFaqSection faqs={albumFaq.faqs} heading={albumFaq.title} />
          <StructuredData id="faq-baby-book" data={faqSchema(albumFaq.faqs)} />
        </section>
      )}

      {!authLoading && user && <p className="book-home__note">{SYNC_SAVED}</p>}
      {needsPlus && (
        <p className="book-home__note">
          {`Basic includes ${ENTITLEMENT_LIMITS.storiesTotal} stories. Plus adds the flipbook, your voice, HD photos, and export. `}
          <Link to={ROUTES.premium} className="baby-book-studio__link">See Plus</Link>
        </p>
      )}
    </div>
  );
}

export default BookHomeTab;
