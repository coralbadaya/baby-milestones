import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '../../routes';
import { clampBookMonth, defaultBookStoryMonth, resolveBookStoryMonth } from '../../utils/bookStoryMonth';
import { routeRendered } from '../../utils/viewTransition';
import { BookBackLink } from './BookLink';
import BookHomeTab from './BookHomeTab';
import StoryStudio from './StoryStudio';
import IdeaStudio from './idea-studio/IdeaStudio';
import FamilyCircleTab from './FamilyCircleTab';
import { useBookIdeas } from '../../hooks/useBookIdeas';
import { useMonthlyAlbum } from '../../hooks/useMonthlyAlbum';
import { usePersonalAlbum } from '../../hooks/usePersonalAlbum';
import '../../styles/baby-book.css';
import '../../styles/baby-book-flow.css';

const FlipBookViewer = lazy(() => import('./FlipBookViewer'));

/** The title of each screen inside the book. A month writes its own. */
const SCREEN_TITLES = {
  ideas: 'Special pages',
  book: 'Flipbook',
  family: 'Family',
};

/**
 * The baby book. Home is the menu: it shows the book and the ways into it.
 * Every other screen starts with one link back to it and one title.
 * `currentMonth` is the baby's real month of life, or null with no birth date.
 */
function BabyBookShell({
  activeTab = 'home',
  birthDate,
  babyName,
  currentMonth,
  firstMoments,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  // A month and the special pages still need a month to work with when the age is unknown.
  const babyAgeMonths = currentMonth || 6;
  const storyMonth = resolveBookStoryMonth(searchParams.get('month'), babyAgeMonths);
  // The month new photos are added to: the open month, or the one the baby is in.
  // Elsewhere, with no birth date, a photo is added without a month rather than a guessed one.
  const albumMonth = activeTab === 'stories'
    ? storyMonth
    : activeTab === 'home'
      ? defaultBookStoryMonth(currentMonth)
      : (currentMonth ?? null);
  const { photos, loading: photosLoading, uploadPhoto, removePhoto, setCover, canSetCover } = useMonthlyAlbum(albumMonth);
  const { album: personalAlbum, ready: albumReady } = usePersonalAlbum();
  const { ideas, generateIdea, generating, loading: ideasLoading } = useBookIdeas(
    photos,
    firstMoments,
    { birthDate, currentMonth },
  );

  const [downloadSlot, setDownloadSlot] = useState(null);

  // A month always carries its number in the address.
  useEffect(() => {
    if (activeTab !== 'stories') return;
    if (clampBookMonth(searchParams.get('month')) != null) return;
    navigate(ROUTES.babyBookStories(storyMonth), { replace: true });
  }, [activeTab, navigate, searchParams, storyMonth]);

  // Month to month takes the place of the month before, so one Back leaves the months.
  const setStoryMonth = (month) => navigate(ROUTES.babyBookStories(month), { replace: true, state: location.state });

  // The new screen is in place: a transition that was waiting for it can run.
  useLayoutEffect(() => {
    routeRendered();
  }, [location.key]);

  // Moving to another screen of the book puts focus on its heading, so a
  // screen reader starts from the top of what is new.
  const shellRef = useRef(null);
  const lastTab = useRef(activeTab);
  useEffect(() => {
    if (lastTab.current === activeTab) return;
    lastTab.current = activeTab;
    shellRef.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, [activeTab]);

  const isHome = activeTab === 'home';
  const title = SCREEN_TITLES[activeTab];

  return (
    <div className="baby-book-shell" ref={shellRef}>
      <div className={`baby-book-shell__inner baby-book-shell__inner--${activeTab}`}>
        {!isHome && (
          <header className="baby-book-shell__topbar">
            <BookBackLink month={activeTab === 'stories' ? storyMonth : null} />
            <span className="baby-book-shell__end" ref={setDownloadSlot} />
          </header>
        )}
        {title && <h1 className="baby-book-shell__title" tabIndex={-1}>{title}</h1>}

        {isHome && (
          <BookHomeTab
            birthDate={birthDate}
            babyName={babyName}
            currentMonth={currentMonth}
            photos={photos}
            photosLoading={photosLoading}
            uploadPhoto={uploadPhoto}
          />
        )}

        {activeTab === 'stories' && (
          <StoryStudio
            babyName={babyName}
            babyAgeMonths={storyMonth}
            currentMonth={currentMonth}
            photos={photos}
            uploadPhoto={uploadPhoto}
            removePhoto={removePhoto}
            setCover={setCover}
            canSetCover={canSetCover}
            onMonthChange={setStoryMonth}
          />
        )}

        {activeTab === 'ideas' && (
          <IdeaStudio
            ideas={ideas}
            ideasLoading={ideasLoading}
            albumPhotos={photos}
            firstMoments={firstMoments}
            birthDate={birthDate}
            generating={generating}
            onGenerate={generateIdea}
            uploadPhoto={uploadPhoto}
          />
        )}

        {activeTab === 'book' && (
          <Suspense
            fallback={(
              <div className="baby-book-album">
                <div className="baby-book-album-frame baby-book-album-frame--loading" role="status">
                  <span>Opening the album…</span>
                </div>
              </div>
            )}
          >
            <FlipBookViewer
              albumPhotos={photos}
              personalAlbum={personalAlbum}
              albumReady={albumReady}
              babyName={babyName}
              birthDate={birthDate}
              downloadSlot={downloadSlot}
            />
          </Suspense>
        )}

        {activeTab === 'family' && (
          <FamilyCircleTab birthDate={birthDate} />
        )}
      </div>

    </div>
  );
}

export default BabyBookShell;
