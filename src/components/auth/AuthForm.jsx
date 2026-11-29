import { useState } from 'react';
import { interact } from '../../utils/haptics';
import Icon from '../Icon';
import DevAuthAssist from './DevAuthAssist';
import { CONTACT_EMAIL } from '../../constants/brand';

/**
 * Sign-in or create-account form (plan P1-6): one job per screen.
 *
 * @param {{
 *   mode?: 'signin' | 'signup',
 *   onSubmit: (values: { email: string, password: string, displayName?: string }) => Promise<void>,
 *   error?: string|null,
 *   errorAction?: import('react').ReactNode, // e.g. a link to the other screen
 * }} props
 */
function AuthForm({ mode = 'signin', onSubmit, error: externalError, errorAction }) {
  const signup = mode === 'signup';
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    interact('tap', 'light');
    try {
      await onSubmit({ email, password, displayName });
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
      interact('tap', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = externalError || error;

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      {signup && (
        <div className="auth-field">
          <label htmlFor="auth-display-name">Your name (optional)</label>
          <input
            id="auth-display-name"
            type="text"
            autoComplete="name"
            autoCapitalize="words"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="How we greet you"
          />
        </div>
      )}

      <div className="auth-field">
        <label htmlFor="auth-email">Email</label>
        <input
          id="auth-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={CONTACT_EMAIL}
        />
      </div>

      <div className="auth-field">
        <label htmlFor="auth-password">Password</label>
        <div className="auth-password">
          <input
            id="auth-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={signup ? 'new-password' : 'current-password'}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={signup ? 'At least 8 characters' : 'Your password'}
          />
          <button
            type="button"
            className="auth-password__toggle"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      {displayError && (
        <p className="auth-error" role="alert">
          <Icon name="warning" size={16} />
          <span>
            {displayError}
            {errorAction ? <> {errorAction}</> : null}
          </span>
        </p>
      )}

      <button type="submit" className="btn-primary auth-submit" disabled={submitting}>
        {submitting ? 'Please wait…' : signup ? 'Create free account' : 'Sign in'}
      </button>

      <DevAuthAssist
        onFillCredentials={({ email: e, password: p, displayName: name }) => {
          setEmail(e);
          setPassword(p);
          if (name) setDisplayName(name);
        }}
      />
    </form>
  );
}

export default AuthForm;

export function AuthPageShell({ title, intro, children, footer }) {
  return (
    <div className="auth-page fade-in">
      <div className="auth-card card-accent-top">
        <header className="auth-card-header">
          <Icon name="heart" size={32} className="auth-card-icon" />
          <h1 className="font-display">{title}</h1>
          {intro && <p className="auth-card-intro">{intro}</p>}
        </header>
        {children}
        {footer}
      </div>
    </div>
  );
}
