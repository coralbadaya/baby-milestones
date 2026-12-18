import { useCallback, useEffect, useMemo } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import PageSection from '../components/PageSection';
import Icon from '../components/Icon';
import MemoryCard from '../components/community/MemoryCard';
import CommunityPostTeaser from '../components/community/CommunityPostTeaser';
import { useAuth } from '../context/AuthContext';
import { useMemories } from '../hooks/useMemories';
import { ROUTES } from '../routes';
import { communityItemPath, memoryMatchesPermalink } from '../utils/communityUrls';
import { trackCommunityComment, trackCommunityReaction } from '../utils/communityTracking';
import { trackEvent } from '../utils/analytics';
import { interact } from '../utils/haptics';
import { usePageMeta } from '../utils/pageMeta';

function excerpt(text = '', max = 155) {
  const flat = String(text).replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
}

/**
 * One Mom Feed post on its own page: the post, every comment and reply, and
 * a few more posts. Comment and Reply anywhere on the site land here.
 */
function CommunityPost() {
  const { itemId } = useParams();
  const { hash } = useLocation();
  const { user } = useAuth();
  const { memories, loading, addComment, reactToMemory, recordShare } = useMemories();

  const memory = useMemo(
    () => memories.find((m) => memoryMatchesPermalink(m, itemId)),
    [memories, itemId],
  );
  const more = useMemo(
    () => [...memories]
      .filter((m) => m !== memory)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 3),
    [memories, memory],
  );

  usePageMeta({
    title: memory ? `${memory.title} — Mom Feed` : 'Mom Feed post',
    description: memory ? excerpt(memory.content) : 'A post from the Yarn Trails Mom Feed.',
    path: communityItemPath('feed', memory?.id || itemId),
    type: 'article',
    robots: !loading && !memory ? 'noindex' : undefined,
  });

  useEffect(() => {
    if (memory) trackEvent('community_post_view', { id: memory.id });
  }, [memory]);

  const wantsComments = hash === '#comments';
  useEffect(() => {
    if (!wantsComments || !memory) return;
    requestAnimationFrame(() => {
      document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [wantsComments, memory]);

  const handleReact = useCallback((memoryId, reaction) => {
    trackCommunityReaction('feed', memoryId, reaction);
    return reactToMemory(memoryId, reaction);
  }, [reactToMemory]);

  const handleComment = useCallback(async (memoryId, text, author, parentId) => {
    const result = await addComment(memoryId, text, author, parentId);
    if (result?.ok) trackCommunityComment('feed', memoryId);
    return result;
  }, [addComment]);

  return (
    <div className="community-post-page">
      <PageSection surface="sand" width="narrow" className="page-body--with-mobile-nav community-post">
        <Link
          to={ROUTES.communityTab('feed')}
          className="community-post__back"
          onClick={() => interact('tap', 'light')}
        >
          <Icon name="caret-left" size={16} />
          Mom Feed
        </Link>

        {memory ? (
          <MemoryCard
            memory={memory}
            variant="page"
            focusComment={wantsComments && Boolean(user)}
            canComment={Boolean(user)}
            onReact={handleReact}
            onAddComment={handleComment}
            onShare={recordShare}
          />
        ) : loading ? (
          <div className="content-card memory-card memory-card--page community-post__skeleton" aria-busy="true" aria-label="Loading the post">
            <span />
            <span />
            <span />
          </div>
        ) : (
          <div className="community-empty">
            <Icon name="speech-bubble" size={48} className="community-empty-icon" />
            <h1 className="community-post__missing">This post is not here any more</h1>
            <p>It may have been taken down by its writer or by us.</p>
            <Link to={ROUTES.communityTab('feed')} className="btn btn-primary">See the Mom Feed</Link>
          </div>
        )}

        {more.length > 0 && (
          <section className="community-post__more" aria-labelledby="more-posts-heading">
            <h2 id="more-posts-heading" className="community-post__more-title">More from other parents</h2>
            <div className="community-teasers">
              {more.map((m) => <CommunityPostTeaser key={m.id} memory={m} />)}
            </div>
          </section>
        )}
      </PageSection>
    </div>
  );
}

export default CommunityPost;
