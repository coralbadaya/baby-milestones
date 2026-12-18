import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { interact } from '../../utils/haptics';
import { formatRelativeTime } from '../../utils/communityHelpers';
import { threadComments } from '../../utils/community';
import { ROUTES } from '../../routes';
import Icon from '../Icon';

/** One text box and its Post button: a comment on the post, or a reply. */
function CommentForm({ onSubmit, placeholder, label, autoFocus = false, inputId, onCancel }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    interact('tap', 'light');
    setBusy(true);
    setFailed(false);
    const result = await onSubmit(trimmed);
    setBusy(false);
    if (result?.ok === false) {
      setFailed(true);
      return;
    }
    setText('');
  };

  return (
    <>
      <form className="comment-form" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          className="comment-input"
          placeholder={placeholder}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Escape' && onCancel) onCancel(); }}
          aria-label={label}
          maxLength={1000}
        />
        <button type="submit" className="comment-submit" disabled={!text.trim() || busy}>
          {busy ? 'Posting…' : 'Post'}
        </button>
      </form>
      {failed && (
        <p className="comment-error" role="alert">That could not be saved. Please try again.</p>
      )}
    </>
  );
}

function CommentBody({ comment }) {
  return (
    <>
      <div className="comment-meta">
        <span className="comment-author">{comment.author}</span>
        <span className="comment-time">{formatRelativeTime(comment.timestamp)}</span>
      </div>
      <p className="comment-text">{comment.text}</p>
    </>
  );
}

/**
 * Comments on a post, with one level of replies. Writing needs an account, so
 * every comment that shows here is stored and can be moderated.
 * `focusInput` puts the cursor in the comment box (a link to #comments).
 */
function CommentSection({ comments, canComment = false, onAddComment, focusInput = false, sectionId }) {
  const location = useLocation();
  const [replyTo, setReplyTo] = useState(null);
  const threads = threadComments(comments);
  const signIn = { pathname: ROUTES.login };
  const signInState = { from: `${location.pathname}#comments` };

  return (
    <div className="comment-section" id={sectionId}>
      {threads.length > 0 && (
        <ul className="comment-list">
          {threads.map(({ comment, replies }) => (
            <li key={comment.id} className="comment-thread">
              <div className="comment-item">
                <CommentBody comment={comment} />
                {canComment && (
                  <button
                    type="button"
                    className="comment-reply-btn"
                    aria-expanded={replyTo === comment.id}
                    onClick={() => {
                      interact('tap', 'selection');
                      setReplyTo((open) => (open === comment.id ? null : comment.id));
                    }}
                  >
                    <Icon name="reply" size={14} />
                    Reply
                  </button>
                )}
              </div>
              {(replies.length > 0 || replyTo === comment.id) && (
                <ul className="comment-replies">
                  {replies.map((reply) => (
                    <li key={reply.id} className="comment-item comment-item--reply">
                      <CommentBody comment={reply} />
                    </li>
                  ))}
                  {replyTo === comment.id && (
                    <li className="comment-reply-form">
                      <CommentForm
                        autoFocus
                        placeholder={`Reply to ${comment.author}…`}
                        label={`Reply to ${comment.author}`}
                        onCancel={() => setReplyTo(null)}
                        onSubmit={async (text) => {
                          const result = await onAddComment(text, comment.id);
                          if (result?.ok !== false) setReplyTo(null);
                          return result;
                        }}
                      />
                    </li>
                  )}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
      {canComment ? (
        <>
          <CommentForm
            inputId={sectionId ? `${sectionId}-input` : undefined}
            autoFocus={focusInput}
            placeholder={threads.length ? 'Add a comment…' : 'Be the first to comment…'}
            label="Comment"
            onSubmit={(text) => onAddComment(text, null)}
          />
          <p className="comment-notice">We will email you when someone replies. Turn this off under Account → More.</p>
        </>
      ) : (
        <p className="comment-signin">
          <Link to={signIn} state={signInState} onClick={() => interact('tap', 'light')}>Sign in</Link>
          {' '}to comment or reply.
        </p>
      )}
    </div>
  );
}

export default CommentSection;
