import { lazy, Suspense, useEffect, useState } from 'react';
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../Icon';
import { PLUS_PROMO_OPEN } from '../../constants/premium';
import { ROUTES } from '../../routes';
import { clampBookMonth, resolveBookStoryMonth } from '../../utils/bookStoryMonth';
import BookHomeTab from './BookHomeTab';
import StoryStudio from './StoryStudio';
import IdeaStudio from './idea-studio/IdeaStudio';
import FamilyCircleTab from './FamilyCircleTab';
import { useBookIdeas } from '../../hooks/useBookIdeas';
import { useMonthlyAlbum } from '../../hooks/useMonthlyAlbum';
import { usePersonalAlbum } from '../../hooks/usePersonalAlbum';

const FlipBookViewer = lazy(() => import('./FlipBookViewer'));

const TABS = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'stories', label: 'Stories', icon: 'book-open' },
  { id: 'ideas', label: 'Ideas', icon: 'sparkles' },
  { id: 'book', label: 'Flipbook', icon: 'books', plus: true },
  { id: 'family', label: 'Family', icon: 'users' },
];

function BabyBookShell({
  activeTab = 'home',
  birthDate,
  babyName,
  currentMonth,
  firstMoments,
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const babyAgeMonths = currentMonth || 6;
  const storyMonth = resolveBookStoryMonth(searchParams.get('month'), babyAgeMonths);
  const albumMonth = activeTab === 'stories' ? storyMonth : babyAgeMonths;
  const { photos, uploadPhoto } = useMonthlyAlbum(albumMonth);
  const { album: personalAlbum, ready: albumReady } = usePersonalAlbum();
  const { ideas, generateIdea, generating, loading: ideasLoading } = useBookIdeas(
    photos,
    firstMoments,
    { birthDate, currentMonth },
  );

  const [downloadSlot, setDownloadSlot] = useState(null);

  // Stories always carries a first-year month in the URL.
  useEffect(() => {
    if (activeTab !== 'stories') return;
    if (clampBookMonth(searchParams.get('month')) != null) return;
    navigate(ROUTES.babyBookStories(storyMonth), { replace: true });
  }, [activeTab, navigate, searchParams, storyMonth]);

  const goTab = (tabId, month) => {
    if (tabId === 'stories') {
      navigate(ROUTES.babyBookStories(month ?? storyMonth));
      return;
    }
    navigate(ROUTES.babyBookTab(tabId));
  };

  const setStoryMonth = (month) => {
    navigate(ROUTES.babyBookStories(month), { replace: true });
  };

  return (
    <div className="baby-book-shell">
      <div className={`baby-book-shell__inner${activeTab === 'book' ? ' baby-book-shell__inner--book' : ''}`}>
        <header className={`baby-book-shell__topbar${activeTab === 'book' ? '' : ' baby-book-shell__topbar--quiet'}`}>
          <h1 className="baby-book-shell__title">Baby book</h1>
          <span className="baby-book-shell__end" ref={setDownloadSlot} />
        </header>

        <nav className="baby-book-tabbar" aria-label="Baby book sections">
          {TABS.map((tab) => (
            <NavLink
              key={tab.id}
              to={tab.id === 'stories' ? ROUTES.babyBookStories(storyMonth) : ROUTES.babyBookTab(tab.id)}
              className={() => `baby-book-tabbar__btn${tab.id === activeTab ? ' baby-book-tabbar__btn--active' : ''}`}
              aria-current={tab.id === activeTab ? 'page' : undefined}
              aria-label={tab.label}
            >
              {() => (
                <>
                  <span className="baby-book-tabbar__icon" aria-hidden="true">
                    <Icon name={tab.icon} size={18} weight={tab.id === activeTab ? 'fill' : 'regular'} />
                  </span>
                  {tab.label}
                  {tab.plus && !PLUS_PROMO_OPEN && (
                    <span className="baby-book-plus-tag" aria-hidden="true">Plus</span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {activeTab === 'home' && (
          <BookHomeTab
            birthDate={birthDate}
            babyName={babyName}
            currentMonth={babyAgeMonths}
            onOpenStories={(month) => goTab('stories', month)}
          />
        )}

        {activeTab === 'stories' && (
          <StoryStudio
            babyName={babyName}
            babyAgeMonths={storyMonth}
            currentMonth={babyAgeMonths}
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
