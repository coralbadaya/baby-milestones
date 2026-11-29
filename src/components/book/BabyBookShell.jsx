import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import Icon from '../Icon';
import ChildSwitcher from '../children/ChildSwitcher';
import { ROUTES } from '../../routes';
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
  { id: 'book', label: '3D Book', icon: 'books' },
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
  const { photos } = useMonthlyAlbum();
  const { album: personalAlbum, ready: albumReady } = usePersonalAlbum();
  const { blessings } = useVoiceProfiles();
  const { ideas, generateIdea, generating, loading: ideasLoading } = useBookIdeas(
    photos,
    firstMoments,
    { birthDate, currentMonth },
  );

  const [downloadSlot, setDownloadSlot] = useState(null);
  const goTab = (tabId) => {
    navigate(ROUTES.babyBookTab(tabId));
  };

  const babyAgeMonths = currentMonth || 6;

  return (
    <div className="baby-book-shell">
      <div className={`baby-book-shell__inner${activeTab === 'book' ? ' baby-book-shell__inner--book' : ''}`}>
        <header className="baby-book-shell__topbar">
          <button
            type="button"
            className="baby-book-shell__back"
            onClick={() => navigate(ROUTES.baby)}
          >
            <Icon name="caret-left" size={18} />
            <span className="baby-book-shell__back-label">My Baby</span>
          </button>
          <div className="baby-book-shell__title">
            <h1 className="sr-only">Baby book</h1>
            <ChildSwitcher variant="book" fallback={<span aria-hidden="true">Baby Book</span>} />
          </div>
          <span className="baby-book-shell__end" ref={setDownloadSlot} />
        </header>

        {activeTab === 'home' && (
          <BookHomeTab
            birthDate={birthDate}
            babyName={babyName}
            currentMonth={babyAgeMonths}
            onNavigateTab={goTab}
          />
        )}

        {activeTab === 'stories' && (
          <StoryStudio
            birthDate={birthDate}
            babyName={babyName}
            babyAgeMonths={babyAgeMonths}
          />
        )}

        {activeTab === 'ideas' && (
          <IdeaStudio
            ideas={ideas}
            ideasLoading={ideasLoading}
            albumPhotos={photos}
            firstMoments={firstMoments}
            currentMonth={babyAgeMonths}
            birthDate={birthDate}
            generating={generating}
            onGenerate={generateIdea}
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

      <nav className="baby-book-tabbar" aria-label="Baby book sections">
        {TABS.map((tab) => (
          <NavLink
            key={tab.id}
            to={ROUTES.babyBookTab(tab.id)}
            className={({ isActive }) => `baby-book-tabbar__btn${isActive ? ' baby-book-tabbar__btn--active' : ''}`}
            end={tab.id === 'home'}
          >
            {({ isActive }) => (
              <>
                <span className="baby-book-tabbar__icon">
                  <Icon name={tab.icon} size={24} weight={isActive ? 'fill' : 'regular'} />
                </span>
                {tab.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default BabyBookShell;
