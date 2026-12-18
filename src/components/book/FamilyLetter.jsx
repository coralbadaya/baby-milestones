import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { letterOpening, letterDeleteAllowed, letterSavePlan } from '../../utils/familyLetter';
import { ROUTES } from '../../routes';
import Icon from '../Icon';
import BookSheet from './BookSheet';

/**
 * Writing, reading and changing the letter, in a sheet. Deleting asks first,
 * in place: a sealed letter cannot be brought back. Signed out, it says why
 * an account is needed before anything is typed.
 *
 * `letter` is what `useFamilyLetter` returns. The screen that opens the sheet
 * owns it, so the card behind the sheet shows the same letter the sheet saves.
 */
export function LetterSheet({ letter: sealed, onClose }) {
  const { user } = useAuth();
  const location = useLocation();
  const { heading, opens, existing, canSeal, seal, update, remove } = sealed;
  const [letter, setLetter] = useState(existing?.content_text || '');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const run = async (work, fallback) => {
    setBusy(true);
    setError(null);
    try {
      await work();
      onClose();
    } catch {
      setError(fallback);
      setBusy(false);
    }
  };

  if (!user) {
    const back = { from: `${location.pathname}${location.search}` };
    return (
      <BookSheet
        title={heading}
        onClose={onClose}
        footer={(
          <div className="book-sheet__stack">
            <Link to={ROUTES.login} state={back} replace className="baby-book-btn baby-book-btn--primary" data-autofocus>
              Sign in to write it
            </Link>
            <Link to={ROUTES.signup} state={back} replace className="baby-book-btn baby-book-btn--ghost">
              Create a free account
            </Link>
          </div>
        )}
      >
        <p className="book-sheet__text">
          The letter is kept on your account for eighteen years, so it needs one. It stays sealed until {opens}.
        </p>
      </BookSheet>
    );
  }

  const text = letter.trim();

  return (
    <BookSheet
      title={heading}
      onClose={onClose}
      size="wide"
      className="family-letter-sheet"
      footer={asking ? (
        <div role="alertdialog" aria-label="Delete this letter?">
          <p className="book-viewer__ask">Delete this letter? It cannot be brought back.</p>
          <div className="book-style__actions">
            <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={() => setAsking(false)} disabled={busy} autoFocus>
              Keep it
            </button>
            <button
              type="button"
              className="baby-book-btn baby-book-btn--danger"
              onClick={() => {
                if (!letterDeleteAllowed(asking)) return;
                run(remove, 'This letter could not be deleted.');
              }}
              disabled={busy}
            >
              {busy ? 'Deleting…' : 'Delete letter'}
            </button>
          </div>
        </div>
      ) : (
        <div className="book-sheet__stack">
          <button
            type="button"
            className="baby-book-btn baby-book-btn--primary"
            onClick={() => {
              const plan = letterSavePlan(existing, text);
              const work = plan.action === 'update' ? () => update(text) : () => seal(text);
              run(work, 'This letter could not be saved.');
            }}
            disabled={busy || !text || !canSeal}
          >
            {busy ? 'Saving…' : existing ? 'Save letter' : 'Seal letter'}
          </button>
          {existing && (
            <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={() => setAsking(true)} disabled={busy}>
              <Icon name="trash" size={16} />
              Delete letter
            </button>
          )}
        </div>
      )}
    >
      <p className="book-sheet__text">
        It stays sealed until {opens}, in the app and as a closed page in the printed album. You can read and change it until then.
      </p>
      <textarea
        value={letter}
        onChange={(event) => setLetter(event.target.value)}
        placeholder="Dear one, on the day you read this…"
        aria-label="Your letter"
        rows={9}
        className="family-letter-sheet__paper"
        data-autofocus
      />
      {error && <p className="baby-book-studio__error" role="alert">{error}</p>}
    </BookSheet>
  );
}

/** The letter on Family, drawn as an envelope: open while it is unwritten, sealed once it is. */
function LetterCard({ letter, main = false }) {
  const { heading, opens, existing } = letter;
  const [open, setOpen] = useState(false);

  return (
    <section className={`baby-book-glass family-letter${existing ? ' family-letter--sealed' : ''}`} aria-labelledby="family-letter-heading">
      <span className="family-envelope" aria-hidden="true">
        <span className="family-envelope__flap" />
        <span className="family-envelope__seal">{existing ? <Icon name="lock" size={16} weight="bold" /> : '18'}</span>
      </span>
      <div className="family-letter__copy">
        <h2 id="family-letter-heading" className="family-letter__title">{heading}</h2>
        {existing ? (
          <>
            <p className="family-letter__status">Sealed until {opens}.</p>
            <p className="family-letter__opening">&ldquo;{letterOpening(existing.content_text)}&rdquo;</p>
          </>
        ) : (
          <p className="family-letter__status">Write it now. It stays sealed until that birthday.</p>
        )}
        <button
          type="button"
          className={`baby-book-btn${main && !existing ? ' baby-book-btn--primary' : ''} family-letter__action`}
          onClick={() => setOpen(true)}
        >
          {existing ? 'Read or change it' : 'Write the letter'}
        </button>
      </div>

      {open && <LetterSheet letter={letter} onClose={() => setOpen(false)} />}
    </section>
  );
}

export default LetterCard;
