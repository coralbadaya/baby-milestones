import { useState } from 'react';
import { Link } from 'react-router-dom';
import { interact } from '../../utils/haptics';
import { formatRelativeTime } from '../../utils/communityHelpers';
import { ROUTES } from '../../routes';

/**
 * Comments on a post. Writing one needs an account, so every comment that
 * shows here is stored and can be moderated.
 */
function CommentSection({ comments, canComment = false, onAddComment }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    interact('tap', 'light');
    setBusy(true);
    setFailed(false);
    const result = await onAddComment(trimmed);
    setBusy(false);
    if (result?.ok === false) {
      setFailed(true);
      return;
    }
    setText('');
  };

  return (
    <div className="comment-section">
      {comments.length > 0 && (
        <ul className="comment-list">
          {comments.map((c) => (
            <li key={c.id} className="comment-item">
              <div className="comment-meta">
                <span className="comment-author">{c.author}</span>
                <span className="comment-time">{formatRelativeTime(c.timestamp)}</span>
              </div>
              <p className="comment-text">{c.text}</p>
            </li>
          ))}
        </ul>
      )}
      {canComment ? (
        <form className="comment-form" onSubmit={handleSubmit}>
          <input
            type="text"
            className="comment-input"
            placeholder="Add a comment…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Comment"
          />
          <button type="submit" className="comment-submit" disabled={!text.trim() || busy}>
            {busy ? 'Posting…' : 'Post'}
          </button>
        </form>
      ) : (
        <p className="comment-signin">
          <Link to={ROUTES.login} onClick={() => interact('tap', 'light')}>Sign in</Link>
          {' '}to add a comment.
        </p>
      )}
      {failed && (
        <p className="comment-error" role="alert">That comment could not be saved. Please try again.</p>
      )}
    </div>
  );
}

export default CommentSection;
