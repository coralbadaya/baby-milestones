import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthForm, { AuthPageShell } from '../components/auth/AuthForm';
import { useAuth } from '../context/AuthContext';
import { trackEvent } from '../utils/analytics';
import { usePageMeta } from '../utils/pageMeta';
import { nextSiteAfterSignIn } from '../utils/afterSignIn';
import { ROUTES } from '../routes';

/** Sign in (plan P1-6). Creating an account has its own screen. */
function Login() {
  usePageMeta({
    title: 'Sign In',
    description: 'Sign in to your Yarn Trails account.',
    robots: 'noindex, nofollow',
  });
  const location = useLocation();
  const navigate = useNavigate();
  const { signInWithEmail, user } = useAuth();
  const from = location.state?.from || ROUTES.account;
  const [errorCode, setErrorCode] = useState(null);
  // Sent here by another Yarn Trails site (Lullabook): go back there once signed in.
  const nextSite = nextSiteAfterSignIn(location.search, {
    hostname: window.location.hostname,
    override: import.meta.env.VITE_AUTH_COOKIE_DOMAIN || '',
  });

  // "Create an account" keeps the way back, so a new parent returns there too.
  const signupLink = { pathname: ROUTES.signup, search: nextSite ? location.search : '' };

  useEffect(() => {
    if (user && nextSite) window.location.replace(nextSite);
  }, [user, nextSite]);

  if (user && nextSite) return null;
  if (user) return <Navigate to={from} replace />;

  const handleSubmit = async (values) => {
    setErrorCode(null);
    try {
      await signInWithEmail(values);
      trackEvent('login_completed');
      if (!nextSite) navigate(from, { replace: true });
    } catch (error) {
      setErrorCode(error.code || null);
      throw error;
    }
  };

  return (
    <AuthPageShell title="Welcome back" intro="Sign in with the email and password you used before.">
      <AuthForm
        mode="signin"
        onSubmit={handleSubmit}
        errorAction={errorCode === 'invalid_credentials' ? <Link to={signupLink} state={{ from }}>New here? Create an account</Link> : null}
      />
      <p className="auth-forgot">
        <Link to={{ pathname: ROUTES.forgotPassword, search: nextSite ? `?next=${encodeURIComponent(nextSite)}` : '' }} data-action="forgot-password">Forgot your password?</Link>
      </p>
      <p className="auth-switch">
        New to Yarn Trails? <Link to={signupLink} state={{ from }}>Create a free account</Link>
      </p>
    </AuthPageShell>
  );
}

export default Login;
