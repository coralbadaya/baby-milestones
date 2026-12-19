import { useEffect, useState } from 'react';
import Icon from '../Icon';
import { useAuth } from '../../context/AuthContext';
import { emailChangeErrorText, emailChangeNotice, isEmail } from '../../utils/emailChange';
import { INITIAL_HASH, landingNoticeUnseen, markLandingNoticeSeen } from '../../utils/initialHash';

const NOTICE_TEXT = {
  half: 'One link done. Now open the link we sent to your other address to finish.',
  done: 'Your email is changed. Use it to sign in from now on, here and in the Yarn Trails Album.',
};

/**
 * Account → You: the account's email, and changing it. Supabase emails a link to
 * the current and the new address; the change happens once both are opened.
 * Until then the old email still signs in, and `user.new_email` holds the new one.
 */
function ChangeEmail() {
  const { user, requestEmailChange, resendEmailChange } = useAuth();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [sentAgain, setSentAgain] = useState(false);
  const [notice, setNotice] = useState(() => (landingNoticeUnseen() ? emailChangeNotice(INITIAL_HASH) : null));
  const pending = user?.new_email || '';

  // The first link leaves its note in the address; take it out so a refresh does not show it again.
  useEffect(() => {
    if (notice) markLandingNoticeSeen();
    if (notice && /message=|error=/.test(window.location.hash)) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
  }, [notice]);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    const next = email.trim();
    if (!isEmail(next)) {
      setError('Enter the new email address.');
      return;
    }
    if (next.toLowerCase() === String(user?.email || '').toLowerCase()) {
      setError('That is already your email.');
      return;
    }
    setBusy(true);
    try {
      await requestEmailChange(next);
      setOpen(false);
      setEmail('');
      setNotice(null);
    } catch (err) {
      setError(emailChangeErrorText(err));
    }
    setBusy(false);
  };

  const again = async () => {
    setError(null);
    setBusy(true);
    try {
      await resendEmailChange(pending);
      setSentAgain(true);
    } catch (err) {
      setError(emailChangeErrorText(err));
    }
    setBusy(false);
  };

  return (
    <div className="account-email" data-change-email="">
      {notice && notice.kind !== 'error' && (!pending || notice.kind === 'half') ? (
        <p className={`account-email__note${notice.kind === 'done' ? ' account-email__note--ok' : ''}`} role="status" data-email-notice={notice.kind}>
          <Icon name={notice.kind === 'done' ? 'check' : 'envelope'} size={16} />
          <span>{NOTICE_TEXT[notice.kind]}</span>
        </p>
      ) : null}
      {notice?.kind === 'error' ? (
        <p className="account-email__note account-email__note--warn" role="alert" data-email-notice="error">
          <Icon name="warning" size={16} />
          <span>{notice.text}</span>
        </p>
      ) : null}

      {pending ? (
        <div className="account-email__pending" data-email-pending="">
          <p>
            <strong>Waiting for confirmation.</strong> We sent a link to <strong>{user?.email}</strong> and to <strong>{pending}</strong>. Open both to finish. Until then, keep signing in with {user?.email}.
          </p>
          <button type="button" className="btn-ghost account-email__again" onClick={again} disabled={busy || sentAgain} data-action="email-change-resend">
            {sentAgain ? 'Sent again' : busy ? 'Sending…' : 'Send the links again'}
          </button>
        </div>
      ) : open ? (
        <form className="account-you__form" onSubmit={submit} noValidate data-form="change-email">
          <label htmlFor="account-new-email" className="auth-field-label">New email</label>
          <div className="account-inline-form">
            <input
              id="account-new-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              className="account-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
            <button type="submit" className="btn-primary" disabled={busy} data-action="email-change-send">
              {busy ? 'Sending…' : 'Send links'}
            </button>
          </div>
          <p className="account-hint">We will email a link to your current address and to the new one. Open both to finish.</p>
          <button type="button" className="btn-ghost account-email__cancel" onClick={() => { setOpen(false); setError(null); }}>
            Keep {user?.email}
          </button>
        </form>
      ) : (
        <button type="button" className="account-email__change" onClick={() => setOpen(true)} data-action="email-change-open">
          Change email
        </button>
      )}

      {error ? (
        <p className="auth-error" role="alert">
          <Icon name="warning" size={16} />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

export default ChangeEmail;
