import { useState } from 'react';
import { interact } from '../../utils/haptics';
import { getMemoryTypeConfig, formatRelativeTime } from '../../utils/communityHelpers';
import { communityItemUrl } from '../../utils/communityUrls';
import {
  commentInfo,
  reactionActionLabel,
  reactionInfo,
  shareInfo,
} from '../../utils/communityEngagement';
import { trackCommunityShare } from '../../utils/communityTracking';
import Icon from '../Icon';
import CommentSection from './CommentSection';
import ShareButton from './ShareButton';

const REACTIONS = [
  { kind: 'heart', icon: 'heart' },
  { kind: 'celebrate', icon: 'party' },
  { kind: 'support', icon: 'handshake' },
];

function MemoryCard({ memory, highlighted, canComment, onReact, onAddComment, onShare }) {
  const [showComments, setShowComments] = useState(false);
  const typeCfg = getMemoryTypeConfig(memory.type);
  const commentCount = memory.comments.length;
  const shares = memory.shares || 0;

  const handleReact = (kind) => {
    interact('tap', 'light');
    onReact(memory.id, kind);
  };

  const handleShare = (channel) => {
    trackCommunityShare('feed', memory.id, channel);
    onShare?.(memory.id, channel);
  };

  return (
    <article
      id={`community-memory-${memory.id}`}
      className={`content-card memory-card card-accent-top${highlighted ? ' memory-card--permalink' : ''}`}
      style={{ '--cat-color': 'var(--coral-primary)' }}
    >
      <header className="memory-card-header">
        <span className="memory-type-badge">
          <Icon name={typeCfg.icon} size={16} />
          {typeCfg.label}
        </span>
        <span className="memory-card-when">
          {memory.babyAge && <span className="memory-age">{memory.babyAge}</span>}
          <span className="memory-timestamp">{formatRelativeTime(memory.createdAt)}</span>
        </span>
      </header>

      <h3 className="memory-card-title">{memory.title}</h3>
      <p className="memory-card-content">{memory.content}</p>

      {memory.tags?.length > 0 && (
        <div className="memory-tags">
          {memory.tags.map((tag) => (
            <span key={tag} className="memory-tag">#{tag}</span>
          ))}
        </div>
      )}

      <footer className="memory-bar">
        <div className="memory-reactions" role="group" aria-label="React to this post">
          {REACTIONS.map(({ kind, icon }) => {
            const count = memory.reactions[kind] || 0;
            const mine = Boolean(memory.myReactions?.[kind]);
            return (
              <button
                key={kind}
                type="button"
                className={`memory-react-btn memory-tip${mine ? ' is-on' : ''}`}
                aria-pressed={mine}
                aria-label={`${reactionActionLabel(kind, mine)} — ${reactionInfo(kind, count, mine)}`}
                data-tip={reactionInfo(kind, count, mine)}
                onClick={() => handleReact(kind)}
              >
                <Icon name={icon} size={18} weight={mine ? 'fill' : undefined} />
                {count > 0 && <span>{count}</span>}
              </button>
            );
          })}
          <button
            type="button"
            className="memory-action-btn memory-tip"
            aria-expanded={showComments}
            aria-label={`Comments — ${commentInfo(commentCount)}`}
            data-tip={commentInfo(commentCount)}
            onClick={() => {
              interact('tap', 'light');
              setShowComments((open) => !open);
            }}
          >
            <Icon name="speech-bubble" size={18} />
            <span>{commentCount > 0 ? commentCount : 'Comment'}</span>
          </button>
        </div>

        <div className="memory-share">
          <span className="memory-share__count memory-tip" data-tip={shareInfo(shares)} tabIndex={0}>
            {shares > 0 ? `${shares} ${shares === 1 ? 'share' : 'shares'}` : 'Share'}
          </span>
          <ShareButton
            className="share-block--compact"
            iconSize={18}
            title={memory.title}
            text={`${memory.content.slice(0, 120)}…`}
            url={communityItemUrl('feed', memory.id)}
            campaign="community_feed"
            groupLabel="Share this post"
            onShare={handleShare}
          />
        </div>
      </footer>

      {showComments && (
        <CommentSection
          comments={memory.comments}
          canComment={canComment}
          onAddComment={(text) => onAddComment(memory.id, text)}
        />
      )}
    </article>
  );
}

export default MemoryCard;
