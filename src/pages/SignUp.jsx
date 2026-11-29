import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthForm, { AuthPageShell } from '../components/auth/AuthForm';
import { useAuth } from '../context/AuthContext';
import { trackEvent } from '../utils/analytics';
import { usePageMeta } from '../utils/pageMeta';
import { ROUTES } from '../routes';

/** Create an account (plan P1-6). Signing in has its own screen. */
function SignUp() {
  usePageMeta({
    title: 'Create Account',
    description: 'Create a free Yarn Trails account with your email.',
    robots: 'noindex, nofollow',
  });
  const location = useLocation();
  const navigate = useNavigate();
  const { createAccountWithEmail, user } = useAuth();
  const from = location.state?.from || ROUTES.account;
  const [errorCode, setErrorCode] = useState(null);

  useEffect(() => { trackEvent('signup_view'); }, []);

  if (user) return <Navigate to={from} replace />;

  const handleSubmit = async (values) => {
    setErrorCode(null);
    try {
      const result = await createAccountWithEmail(values);
      trackEvent('signup_completed');
      if (!result.session) {
        navigate(ROUTES.verifyEmail, { replace: true, state: { email: values.email, from } });
        return;
      }
      navigate(from, { replace: true });
    } catch (error) {
      setErrorCode(error.code || null);
      throw error;
    }
  };

  return (
    <AuthPageShell
      title="Create your free account"
      intro="Keep your baby’s milestones, vaccines and book safe across your devices. Free, and you can delete it any time."
    >
      <AuthForm
        mode="signup"
        onSubmit={handleSubmit}
        errorAction={errorCode === 'account_exists' ? <Link to={ROUTES.login} state={{ from }}>Sign in instead</Link> : null}
      />
      <p className="auth-switch">
        Already have an account? <Link to={ROUTES.login} state={{ from }}>Sign in</Link>
      </p>
    </AuthPageShell>
  );
}

export default SignUp;
