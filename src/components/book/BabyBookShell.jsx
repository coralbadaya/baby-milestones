import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../Icon';
import { PLUS_PROMO_OPEN } from '../../constants/premium';
import { ROUTES } from '../../routes';
import { clampBookMonth, resolveBookStoryMonth } from '../../utils/bookStoryMonth';
import BookHomeTab from './BookHomeTab';
import StoryStudio from './StoryStudio';
import IdeaStudio from './idea-studio/IdeaStudio';
import FlipBookViewer from './FlipBookViewer';
import FamilyCircleTab from './FamilyCircleTab';
import VoiceBlessingsFeed from './VoiceBlessingsFeed';
import { useVoiceProfiles } from '../../hooks/useVoiceProfiles';
import { useBookIdeas } from '../../hooks/useBookIdeas';
import { useMonthlyAlbum } from '../../hooks/useMonthlyAlbum';
import { usePersonalAlbum } from '../../hooks/usePersonalAlbum';

const TABS = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'stories', label: 'Stories', icon: 'book-open' },
  { id: 'ideas', label: 'Ideas', icon: 'sparkles' },
  { id: 'book', label: '3D Book', icon: 'books', plus: true },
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
  const { blessings } = useVoiceProfiles();
  const { ideas, generateIdea, generating, loading: ideasLoading } = useBookIdeas(
    photos,
    firstMoments,
    { birthDate, currentMonth },
  );

  const [downloadSlot, setDownloadSlot] = useState(null);
  const tabsRef = useRef(null);

  // On a phone the section tabs scroll sideways; keep the open one in view.
  useEffect(() => {
    const active = tabsRef.current?.querySelector('[aria-current="page"]');
    if (!active || !tabsRef.current) return;
    const row = tabsRef.current;
    const left = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: 'auto' });
  }, [activeTab]);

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
        <header className="baby-book-shell__topbar">
          <h1 className="baby-book-shell__title">Baby book</h1>
          <span className="baby-book-shell__end" ref={setDownloadSlot} />
        </header>

        <nav ref={tabsRef} className="baby-book-tabbar" aria-label="Baby book sections">
          {TABS.map((tab) => (
            <NavLink
              key={tab.id}
              to={tab.id === 'stories' ? ROUTES.babyBookStories(storyMonth) : ROUTES.babyBookTab(tab.id)}
              className={() => `baby-book-tabbar__btn${tab.id === activeTab ? ' baby-book-tabbar__btn--active' : ''}`}
              aria-current={tab.id === activeTab ? 'page' : undefined}
            >
              {() => (
                <>
                  <span className="baby-book-tabbar__icon">
                    <Icon name={tab.icon} size={18} weight={tab.id === activeTab ? 'fill' : 'regular'} />
                  </span>
                  {tab.label}
                  {tab.plus && <span className="baby-book-plus-tag">{PLUS_PROMO_OPEN ? 'Promo' : 'Plus'}</span>}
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
            onNavigateTab={goTab}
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
          <FlipBookViewer
            albumPhotos={photos}
            personalAlbum={personalAlbum}
            albumReady={albumReady}
            babyName={babyName}
            birthDate={birthDate}
            downloadSlot={downloadSlot}
          />
        )}

        {activeTab === 'family' && (
          <>
            <FamilyCircleTab birthDate={birthDate} />
            <section className="baby-book-family__blessings">
              <h3 className="baby-book-section-title baby-book-family__blessings-title">Voice blessings</h3>
              <VoiceBlessingsFeed blessings={blessings} />
            </section>
          </>
        )}
      </div>

    </div>
  );
}

export default BabyBookShell;
