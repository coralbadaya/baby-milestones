import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '../../../routes';
import BookSheet from '../BookSheet';

/**
 * Asked before any writing starts: a story is saved to an account. Signing in
 * brings the parent straight back to the month they were on.
 */
function StorySignInSheet({ month, onClose }) {
  const location = useLocation();
  const back = { from: `${location.pathname}${location.search}` };

  return (
    <BookSheet
      title={`Sign in to write month ${month}’s story`}
      onClose={onClose}
      footer={(
        <div className="book-sheet__stack">
          {/* `replace`: the sheet's own history step gives way to the sign-in page. */}
          <Link to={ROUTES.login} state={back} replace className="baby-book-btn baby-book-btn--primary" data-autofocus>
            Sign in
          </Link>
          <Link to={ROUTES.signup} state={back} replace className="baby-book-btn baby-book-btn--ghost">
            Create a free account
          </Link>
        </div>
      )}
    >
      <p className="book-sheet__text">
        A story is saved to your account, so it is there on every phone you use and in the Flipbook.
      </p>
      <p className="book-sheet__text">
        The photos you added here stay in this browser until you sign in.
      </p>
    </BookSheet>
  );
}

export default StorySignInSheet;
