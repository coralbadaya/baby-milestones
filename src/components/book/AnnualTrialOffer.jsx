import { Link } from 'react-router-dom';
import { ROUTES } from '../../routes';
import BookSheet from './BookSheet';

function AnnualTrialOffer({ open, onClose, onAccept }) {
  if (!open) return null;

  return (
    <BookSheet
      title="Your first story is ready"
      onClose={onClose}
      footer={(
        <div className="book-sheet__stack">
          <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={onAccept} data-autofocus>
            Start 7-day trial
          </button>
          <Link to={ROUTES.premium} replace className="baby-book-btn baby-book-btn--ghost">
            Compare plans
          </Link>
          <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={onClose}>
            Maybe later
          </button>
        </div>
      )}
    >
      <p className="book-sheet__text">
        Turn every month into an illustrated page. Try Yarn Trails Plus free for 7 days
        on the annual plan: unlimited stories, voice narration, and the flipbook.
      </p>
    </BookSheet>
  );
}

export default AnnualTrialOffer;
