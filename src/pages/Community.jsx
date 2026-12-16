import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import PageHero from '../components/PageHero';
import PageSection from '../components/PageSection';
import SectionHeader from '../components/SectionHeader';
import Icon from '../components/Icon';
import { Link, useNavigate } from 'react-router-dom';
import { interact } from '../utils/haptics';
import { COMMUNITY_TAGLINE } from '../constants/brand';
import { usePageMeta } from '../utils/pageMeta';
import { COMMUNITY_CREATE_META, getStaticMeta } from '../seo/routes';
import { ROUTES } from '../routes';
import { communityItemPath } from '../utils/communityUrls';
import { useAuth } from '../context/AuthContext';
import { trackEvent } from '../utils/analytics';
import { trackCommunityComment, trackCommunityReaction } from '../utils/communityTracking';
import { useMemories } from '../hooks/useMemories';
import { useCommunityRecipes } from '../hooks/useCommunityRecipes';
import { useCommunityTips } from '../hooks/useCommunityTips';
import MemoryFeed from '../components/community/MemoryFeed';
import RecipeFeed from '../components/community/RecipeFeed';
import TipsFeed from '../components/community/TipsFeed';
import CreateMemory from '../components/community/CreateMemory';
import HubSeoBanner from '../components/HubSeoBanner';

const TABS = [
  { id: 'feed', label: 'Feed', icon: 'speech-bubble' },
  { id: 'recipes', label: 'Recipes', icon: 'baby-bottle' },
  { id: 'tips', label: 'Tips', icon: 'light-bulb' },
  { id: 'create', label: 'Create', icon: 'sparkles' },
];

function formatBabyAge(currentMonth) {
  if (!currentMonth) return '';
  return `${currentMonth} month${currentMonth === 1 ? '' : 's'}`;
}

const TAB_META = {
  feed: {
    title: 'Mom Feed',
    description: 'Share memories, tips, and baby milestones with other parents.',
  },
  recipes: {
    title: 'Baby Recipes',
    description: 'Baby food recipes and first foods — purées, khichdi, finger foods, and more.',
  },
  tips: {
    title: 'Parenting Tips',
    description: 'Real parenting tips on teething, sleep, feeding, and more.',
  },
  create: {
    title: 'Share a Memory',
    description: 'Post a milestone, tip, or sweet moment for other moms.',
  },
};

function Community({ currentMonth, tab, itemId }) {
  const navigate = useNavigate();
  const tabMeta = tab === 'create'
    ? COMMUNITY_CREATE_META
    : (getStaticMeta(ROUTES.communityTab(tab)) || TAB_META[tab] || TAB_META.feed);
  usePageMeta({
    ...tabMeta,
    path: itemId ? communityItemPath(tab, itemId) : ROUTES.communityTab(tab),
  });
  const {
    memories,
    loading: memoriesLoading,
    addMemory,
    addComment,
    reactToMemory,
    recordShare,
    submitStatus,
    clearSubmitStatus,
  } = useMemories();
  const { user, loading: authLoading } = useAuth();
  const { recipes, loading: recipesLoading } = useCommunityRecipes();
  const { tips, loading: tipsLoading } = useCommunityTips();

  useEffect(() => {
    if (tab) trackEvent('community_tab', { tab });
  }, [tab]);

  useEffect(() => {
    if (tab !== 'create') clearSubmitStatus();
  }, [tab, clearSubmitStatus]);

  const tabsRef = useRef(null);
  const tabChosen = useRef(false);

  // Changing tab keeps the page where it is. Only when the tab bar has
  // scrolled out of sight does the page move, so the bar sits under the
  // header with the new tab's posts straight below it.
  const handleTab = useCallback((id) => {
    if (id === tab) return;
    interact('tap', 'selection');
    tabChosen.current = true;
    navigate(ROUTES.communityTab(id), { state: { keepScroll: true } });
  }, [navigate, tab]);

  useLayoutEffect(() => {
    if (!tabChosen.current) return;
    tabChosen.current = false;
    const bar = tabsRef.current;
    if (!bar) return;
    const header = document.querySelector('.header');
    const below = (header?.getBoundingClientRect().bottom || 0) + 16;
    const top = bar.getBoundingClientRect().top;
    if (top < below) {
      window.scrollTo({ top: window.scrollY + top - below, left: 0, behavior: 'instant' });
    }
  }, [tab]);

  const handleReact = useCallback((memoryId, reaction) => {
    trackCommunityReaction('feed', memoryId, reaction);
    return reactToMemory(memoryId, reaction);
  }, [reactToMemory]);

  const handleComment = useCallback(async (memoryId, text, author) => {
    const result = await addComment(memoryId, text, author);
    if (result?.ok) trackCommunityComment('feed', memoryId);
    return result;
  }, [addComment]);

  const handleCreate = useCallback(async (memory) => {
    const result = await addMemory(memory);
    if (result?.pending) {
      navigate(ROUTES.communityTab('create'));
      return;
    }
    if (result?.ok) {
      navigate(ROUTES.communityTab('feed'));
    }
  }, [addMemory, navigate]);

  return (
    <div className="community-page-wrap">
      <PageHero
        imageKey="community"
        layout="split"
        eyebrow="Connection"
        title="Community"
        subtitle={COMMUNITY_TAGLINE}
        size="md"
      />

      <PageSection surface="sand" width="narrow">
        <SectionHeader
          eyebrow="Yarn Trails Community"
          title={TAB_META[tab]?.title || 'Community'}
          subtitle={TAB_META[tab]?.description}
        />
        <nav ref={tabsRef} className="community-tabs community-tabs--editorial" role="tablist" aria-label="Community sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`community-tab${tab === t.id ? ' active' : ''}`}
              onClick={() => handleTab(t.id)}
            >
              <Icon name={t.icon} size={18} className="community-tab-icon" />
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </PageSection>

      <PageSection
        surface="white"
        width={tab === 'feed' ? 'wide' : 'narrow'}
        className="page-body--with-mobile-nav"
      >
        <div
          className={`community-panel community-panel--editorial${tab === 'feed' ? ' community-panel--feed' : ''}`}
          role="tabpanel"
        >
          {tab === 'feed' && (
            memoriesLoading ? (
              <p className="community-loading">Loading feed…</p>
            ) : (
              <MemoryFeed
                memories={memories}
                itemId={itemId}
                canComment={Boolean(user)}
                onReact={handleReact}
                onAddComment={handleComment}
                onShare={recordShare}
              />
            )
          )}
          {tab === 'recipes' && (
            <>
              <HubSeoBanner pathname={ROUTES.communityTab('recipes')} />
              {recipesLoading ? (
                <p className="community-loading">Loading recipes…</p>
              ) : (
                <RecipeFeed recipes={recipes} itemId={itemId} />
              )}
            </>
          )}
          {tab === 'tips' && (
            tipsLoading ? (
              <p className="community-loading">Loading tips…</p>
            ) : (
              <TipsFeed tips={tips} itemId={itemId} />
            )
          )}
          {tab === 'create' && (
            <>
              {submitStatus?.type === 'pending' && (
                <p className="community-notice community-notice--success" role="status">
                  {submitStatus.message}
                </p>
              )}
              {submitStatus?.type === 'error' && (
                <p className="community-form-error" role="alert">{submitStatus.message}</p>
              )}
              {!authLoading && !user ? (
                <div className="community-signin">
                  <h3>Sign in to post</h3>
                  <p>
                    Posts are saved to your account and go to our team for a quick review before they appear
                    in the feed. Nothing you write here is kept only on this phone.
                  </p>
                  <Link to={ROUTES.login} className="btn-primary" onClick={() => interact('tap', 'light')}>
                    Sign in or create an account
                  </Link>
                </div>
              ) : (
                <CreateMemory
                  onSubmit={handleCreate}
                  defaultBabyAge={formatBabyAge(currentMonth)}
                />
              )}
            </>
          )}
        </div>
      </PageSection>
    </div>
  );
}

export default Community;
