import { Link } from 'react-router-dom';
import Icon from '../Icon';
import { interact } from '../../utils/haptics';
import { formatRelativeTime, getMemoryTypeConfig } from '../../utils/communityHelpers';
import { communityItemPath } from '../../utils/communityUrls';
import { latestComment } from '../../utils/community';
import { commentInfo } from '../../utils/communityEngagement';

/**
 * A Mom Feed post in brief, for Today and under a post. The card opens the
 * post; Comment and Reply open it at its comment box. A heart can be given
 * in place when `onReact` is passed.
 */
function CommunityPostTeaser({ memory, onReact }) {
  const path = communityItemPath('feed', memory.id);
  const type = getMemoryTypeConfig(memory.type);
  const last = latestComment(memory);
  const commentCount = memory.comments?.length || 0;
  const hearts = memory.reactions?.heart || 0;
  const likedIt = Boolean(memory.myReactions?.heart);
  const likes = hearts + (memory.reactions?.celebrate || 0) + (memory.reactions?.support || 0);
  const tap = () => interact('tap', 'light');

  return (
    <article className="community-teaser">
      <Link to={path} className="community-teaser__open" onClick={tap}>
        <span className="community-teaser__top">
          <span className="memory-type-badge">
            <Icon name={type.icon} size={14} />
            {type.label}
          </span>
          <span className="community-teaser__when">
            {memory.babyAge ? `${memory.babyAge} · ` : ''}
            {formatRelativeTime(memory.createdAt)}
          </span>
        </span>
        <span className="community-teaser__title">{memory.title}</span>
        <span className="community-teaser__text">{memory.content}</span>
        {last && (
          <span className="community-teaser__reply">
            <Icon name="speech-bubble" size={14} />
            <span><strong>{last.author}</strong> {last.text}</span>
          </span>
        )}
      </Link>

      <footer className="community-teaser__bar">
        {onReact ? (
          <button
            type="button"
            className={`community-teaser__btn${likedIt ? ' is-on' : ''}`}
            aria-pressed={likedIt}
            aria-label={likedIt ? 'Remove your heart' : 'Give this post a heart'}
            onClick={() => { tap(); onReact(memory.id, 'heart'); }}
          >
            <Icon name="heart" size={16} weight={likedIt ? 'fill' : undefined} />
            <span>{likes > 0 ? likes : ''}</span>
          </button>
        ) : (
          likes > 0 && (
            <span className="community-teaser__count">
              <Icon name="heart" size={16} />
              {likes}
            </span>
          )
        )}
        <Link
          to={`${path}#comments`}
          className="community-teaser__btn"
          aria-label={`${commentInfo(commentCount)}. Comment on this post`}
          onClick={tap}
        >
          <Icon name="speech-bubble" size={16} />
          <span>{commentCount > 0 ? commentCount : 'Comment'}</span>
        </Link>
        {last && (
          <Link
            to={`${path}#comments`}
            className="community-teaser__btn community-teaser__btn--reply"
            onClick={tap}
          >
            <Icon name="reply" size={16} />
            <span>Reply</span>
          </Link>
        )}
      </footer>
    </article>
  );
}

export default CommunityPostTeaser;
