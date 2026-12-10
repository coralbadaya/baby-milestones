import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../Icon';
import { ROUTES } from '../../routes';
import { clampBookMonth, defaultBookStoryMonth, resolveBookStoryMonth } from '../../utils/bookStoryMonth';
import BookHomeTab from './BookHomeTab';
import StoryStudio from './StoryStudio';
import IdeaStudio from './idea-studio/IdeaStudio';
import FamilyCircleTab from './FamilyCircleTab';
import { useBookIdeas } from '../../hooks/useBookIdeas';
import { useMonthlyAlbum } from '../../hooks/useMonthlyAlbum';
import { usePersonalAlbum } from '../../hooks/usePersonalAlbum';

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
  const { photos, uploadPhoto } = useMonthlyAlbum(albumMonth);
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

  const openMonth = (month) => navigate(ROUTES.babyBookStories(month ?? storyMonth));
  const setStoryMonth = (month) => navigate(ROUTES.babyBookStories(month), { replace: true });

  const isHome = activeTab === 'home';
  const title = SCREEN_TITLES[activeTab];

  return (
    <div className="baby-book-shell">
      <div className={`baby-book-shell__inner${activeTab === 'book' ? ' baby-book-shell__inner--book' : ''}`}>
        {!isHome && (
          <header className="baby-book-shell__topbar">
            <Link to={ROUTES.babyBook} className="baby-book-shell__back">
              <Icon name="caret-left" size={18} weight="bold" />
              Baby book
            </Link>
            <span className="baby-book-shell__end" ref={setDownloadSlot} />
          </header>
        )}
        {title && <h1 className="baby-book-shell__title">{title}</h1>}

        {isHome && (
          <BookHomeTab
            birthDate={birthDate}
            babyName={babyName}
            currentMonth={currentMonth}
            photos={photos}
            uploadPhoto={uploadPhoto}
            onOpenMonth={openMonth}
          />
        )}

        {activeTab === 'stories' && (
          <StoryStudio
            babyName={babyName}
            babyAgeMonths={storyMonth}
            currentMonth={currentMonth}
            photos={photos}
            uploadPhoto={uploadPhoto}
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
          <Suspense fallback={<p className="baby-book-section-sub">Opening the book…</p>}>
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
