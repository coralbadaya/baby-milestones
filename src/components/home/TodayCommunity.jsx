import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon';
import { interact } from '../../utils/haptics';
import SectionHeader from '../SectionHeader';
import Reveal from './Reveal';
import CommunityPostTeaser from '../community/CommunityPostTeaser';
import { useMemories } from '../../hooks/useMemories';
import { pickTodayPosts } from '../../utils/community';
import { trackCommunityReaction } from '../../utils/communityTracking';
import { ROUTES } from '../../routes';

/**
 * Three Mom Feed posts on Today, picked for this baby's age, then for what
 * other parents are talking about, then for what is new. Commenting or
 * replying opens the post's own page.
 */
function TodayCommunity({ currentMonth }) {
  const { memories, loading, reactToMemory } = useMemories();
  const posts = useMemo(() => pickTodayPosts(memories, currentMonth), [memories, currentMonth]);

  if (!loading && posts.length === 0) return null;

  const onReact = (id, kind) => {
    trackCommunityReaction('feed', id, kind);
    return reactToMemory(id, kind);
  };

  return (
    <Reveal as="section" className="td-wrap td-section td-community" aria-labelledby="today-community-heading">
      <SectionHeader
        id="today-community-heading"
        eyebrow="Community"
        title="From other parents"
        subtitle={currentMonth
          ? `Moments and tips from parents with babies around month ${currentMonth}.`
          : 'Moments, tips and real talk from the Mom Feed.'}
        linkTo={ROUTES.communityTab('feed')}
        linkLabel="See the feed →"
      />
      {loading ? (
        <div className="community-teasers community-teasers--rail" aria-busy="true" aria-label="Loading posts">
          {[0, 1, 2].map((i) => <div key={i} className="community-teaser community-teaser--skeleton" />)}
        </div>
      ) : (
        <div className="community-teasers community-teasers--rail">
          {posts.map((m) => <CommunityPostTeaser key={m.id} memory={m} onReact={onReact} />)}
          {posts.length < 3 && (
            <Link
              to={ROUTES.communityTab('create')}
              className="community-teaser community-teaser--invite"
              onClick={() => interact('tap', 'light')}
            >
              <span className="community-teaser__invite-icon" aria-hidden="true">
                <Icon name="sparkles" size={26} />
              </span>
              <span className="community-teaser__title">Share a moment</span>
              <span className="community-teaser__text">
                A first smile, a tip that worked, a hard night. Other parents are listening.
              </span>
              <span className="community-teaser__invite-cta">Write a post →</span>
            </Link>
          )}
        </div>
      )}
    </Reveal>
  );
}

export default TodayCommunity;
