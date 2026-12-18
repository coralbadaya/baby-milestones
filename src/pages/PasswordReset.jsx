import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icon';
import { AuthPageShell } from '../components/auth/AuthForm';
import { useAuth } from '../context/AuthContext';
import { trackEvent } from '../utils/analytics';
import { nextSiteAfterSignIn } from '../utils/afterSignIn';
import { usePageMeta } from '../utils/pageMeta';
import { ROUTES } from '../routes';
import { MIN_PASSWORD, resetErrorText } from '../utils/passwordReset';

function NewPasswordForm({ onDone }) {
  const { updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (password !== again) {
      setError('The two passwords are not the same.');
      return;
    }
    setSaving(true);
    try {
      await updatePassword(password);
      onDone();
    } catch (err) {
      setError(resetErrorText(err));
    }
    setSaving(false);
  };

  return (
    <form className="auth-form" onSubmit={submit} noValidate data-form="new-password">
      <div className="auth-field">
        <label htmlFor="reset-password">New password</label>
        <div className="auth-password">
          <input id="reset-password" type={show ? 'text' : 'password'} autoComplete="new-password" required minLength={MIN_PASSWORD} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={`At least ${MIN_PASSWORD} characters`} />
          <button type="button" className="auth-password__toggle" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow((v) => !v)}>
            {show ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>
      <div className="auth-field">
        <label htmlFor="reset-password-again">New password again</label>
        <input id="reset-password-again" type={show ? 'text' : 'password'} autoComplete="new-password" required value={again} onChange={(e) => setAgain(e.target.value)} />
      </div>
      {error && (
        <p className="auth-error" role="alert">
          <Icon name="warning" size={16} />
          <span>{error}</span>
        </p>
      )}
      <button type="submit" className="btn-primary auth-submit" disabled={saving}>
        {saving ? 'Saving…' : 'Save new password'}
      </button>
    </form>
  );
}

/**
 * Forgot password (/forgot-password) and choosing a new one (/reset-password).
 *
 * 1. The parent gives their email; Supabase sends the "Reset password" email.
 * 2. Its link brings them back signed in for this one purpose (Supabase calls it
 *    PASSWORD_RECOVERY), or they type the 6-digit code from it here.
 * 3. They choose a new password and are signed in, on this site and on
 *    book.yarntrails.com (the sign-in is shared). `?next=` (a Yarn Trails site
 *    only, see afterSignIn.js) is where they go afterwards.
 */
function PasswordReset() {
  usePageMeta({ title: 'Reset your password', description: 'Choose a new password for your Yarn Trails account.', robots: 'noindex, nofollow' });
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading, passwordRecovery, requestPasswordReset, verifyRecoveryCode } = useAuth();
  const onResetPage = location.pathname === ROUTES.resetPassword;
  const query = new URLSearchParams(location.search);
  const nextSite = nextSiteAfterSignIn(location.search, { hostname: window.location.hostname, override: import.meta.env.VITE_AUTH_COOKIE_DOMAIN || '' });

  const [email, setEmail] = useState(() => query.get('email') || '');
  const [step, setStep] = useState('email');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [code, setCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [done, setDone] = useState(false);

  // A reset link lands here signed in; so does a code typed below.
  const choosing = Boolean(user) && (passwordRecovery || onResetPage);

  useEffect(() => {
    if (!done) return undefined;
    const t = setTimeout(() => {
      if (nextSite) window.location.replace(nextSite);
      else navigate(ROUTES.account, { replace: true });
    }, 1800);
    return () => clearTimeout(t);
  }, [done, nextSite, navigate]);

  const send = async (e) => {
    e?.preventDefault();
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter the email you signed up with.');
      return;
    }
    setSending(true);
    try {
      await requestPasswordReset(email, nextSite || '');
      trackEvent('password_reset_requested');
      setStep('sent');
    } catch (err) {
      setError(resetErrorText(err));
    }
    setSending(false);
  };

  const useCode = async (e) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6,10}$/.test(code.trim())) {
      setError('Enter the code from the email.');
      return;
    }
    setChecking(true);
    try {
      await verifyRecoveryCode({ email, token: code });
    } catch (err) {
      setError(resetErrorText(err));
    }
    setChecking(false);
  };

  const signInLink = { pathname: ROUTES.login, search: nextSite ? `?next=${encodeURIComponent(nextSite)}` : '' };

  if (done) {
    return (
      <AuthPageShell title="Password changed" intro="You are signed in with your new password.">
        <p className="auth-switch" data-reset="done">
          {nextSite ? 'Taking you back…' : <Link to={ROUTES.account}>Go to your account</Link>}
        </p>
      </AuthPageShell>
    );
  }

  if (choosing) {
    return (
      <AuthPageShell title="Choose a new password" intro={user?.email ? `For ${user.email}.` : undefined}>
        <NewPasswordForm onDone={() => setDone(true)} />
      </AuthPageShell>
    );
  }

  if (onResetPage && loading) {
    return <AuthPageShell title="Checking your link…" />;
  }

  if (step === 'sent') {
    return (
      <AuthPageShell title="Check your email" intro={`If ${email.trim()} has a Yarn Trails account, we have sent it a link to reset the password. It can take a minute; look in spam too.`}>
        <form className="auth-form" onSubmit={useCode} noValidate data-form="reset-code">
          <p className="auth-card-intro">Open the link in the email on this device. If the email has a code instead, enter it here:</p>
          <div className="auth-field">
            <label htmlFor="reset-code">Code from the email</label>
            <input id="reset-code" inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
          </div>
          {error && (
            <p className="auth-error" role="alert">
              <Icon name="warning" size={16} />
              <span>{error}</span>
            </p>
          )}
          <button type="submit" className="btn-primary auth-submit" disabled={checking}>
            {checking ? 'Checking…' : 'Continue'}
          </button>
        </form>
        <p className="auth-switch">
          No email? <button type="button" className="auth-link-button" onClick={() => send()} disabled={sending}>{sending ? 'Sending…' : 'Send it again'}</button> · <Link to={signInLink}>Back to sign in</Link>
        </p>
      </AuthPageShell>
    );
  }

  return (
    <AuthPageShell
      title={onResetPage ? 'This link has expired' : 'Forgot your password?'}
      intro={onResetPage ? 'Reset links work once and for a short time. Ask for a new one below.' : 'Enter the email you signed up with and we will send you a link to choose a new password.'}
    >
      <form className="auth-form" onSubmit={send} noValidate data-form="reset-email">
        <div className="auth-field">
          <label htmlFor="auth-email">Email</label>
          <input id="auth-email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {error && (
          <p className="auth-error" role="alert">
            <Icon name="warning" size={16} />
            <span>{error}</span>
          </p>
        )}
        <button type="submit" className="btn-primary auth-submit" disabled={sending}>
          {sending ? 'Sending…' : 'Email me a reset link'}
        </button>
      </form>
      <p className="auth-switch">
        Remembered it? <Link to={signInLink}>Back to sign in</Link>
      </p>
    </AuthPageShell>
  );
}

export default PasswordReset;
