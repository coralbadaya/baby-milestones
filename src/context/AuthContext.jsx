import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../utils/supabaseClient';
import { isPremiumActive } from '../utils/membership';
import { readLocalPremium } from '../utils/localPremium';
import { PREMIUM_STORAGE_KEY, PLANS, PLUS_PROMO_OPEN } from '../constants/premium';
import { isEmailNotConfirmedError, isEmailVerified, isInvalidCredentialsError } from '../utils/auth';
import { trackEvent } from '../utils/analytics';
import { joinVia, noteArrival, signupVia, THIS_APP } from '../utils/arrival';
import { ROUTES } from '../routes';
import { clearAccountCache, SIGNED_OUT_FLAG } from '../utils/signOutCleanup';

const AuthContext = createContext(null);

export { isEmailVerified };

const PROFILE_FIELDS = 'id, display_name, role, created_at';
// Where the account was made and how this user arrived (20261212120000_platform_members.sql).
const SOURCE_FIELDS = 'created_on, came_from, came_via, joined_at';

async function fetchProfile(userId) {
  const read = (fields) => supabase.from('profiles').select(fields).eq('id', userId).maybeSingle();
  let { data, error } = await read(`${PROFILE_FIELDS}, ${SOURCE_FIELDS}`);
  // A database without the source columns yet: carry on without them.
  if (error?.code === '42703') ({ data, error } = await read(PROFILE_FIELDS));
  if (error) throw error;
  return data;
}

/**
 * An account made at Lullabook is not a Yarn Trails user until it opens Yarn
 * Trails. This is that moment: record it, once, with the way in.
 */
async function markJoinedIfNew(profile) {
  if (!profile || profile.joined_at !== null) return profile;
  const { data, error } = await supabase.rpc('yarntrails_mark_joined', { p_via: joinVia() });
  if (error || !data) return profile;
  return { ...profile, joined_at: data, came_via: profile.came_via || joinVia() };
}

/** What a new account says about itself: the site it was made on and the way in. */
const signUpSource = () => ({ signup_app: THIS_APP, signup_via: signupVia() });

noteArrival();

async function fetchMembership(userId) {
  const { data, error } = await supabase
    .from('memberships')
    .select('user_id, plan, status, source, trial_ends_at, premium_until, promo_code_id, updated_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  // Arrived from a password-reset email: the next screen is "choose a new password".
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [profile, setProfile] = useState(null);
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [localPremiumTick, setLocalPremiumTick] = useState(0);

  const refreshProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      setMembership(null);
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    try {
      const [p, m] = await Promise.all([fetchProfile(userId).then(markJoinedIfNew), fetchMembership(userId)]);
      setProfile(p);
      setMembership(m);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (!mounted) return;
      setSession(s);
      if (s?.user) {
        // Membership normally arrives in well under a second. If it doesn't,
        // stop the "Loading…" anyway; it fills in when it arrives.
        const giveUp = setTimeout(() => mounted && setLoading(false), 2500);
        refreshProfile(s.user.id).finally(() => {
          clearTimeout(giveUp);
          if (mounted) setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      if (s?.user) {
        refreshProfile(s.user.id);
      } else {
        setProfile(null);
        setMembership(null);
        setProfileLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [refreshProfile]);

  const signUp = useCallback(async ({ email, password, displayName }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName, ...signUpSource() } },
    });
    if (error) throw error;
    return data;
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }, []);

  const confirmEmailForLogin = useCallback(async (email, password) => {
    const res = await fetch('/api/auth-confirm-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || 'Could not open this account yet.');
    }
  }, []);

  /**
   * Sign in only (plan P1-6). The old single form fell through to creating an
   * account, so a mistyped email silently made a second account.
   */
  const signInWithEmail = useCallback(async ({ email, password }) => {
    const trimmed = email.trim();
    const first = await supabase.auth.signInWithPassword({ email: trimmed, password });
    if (!first.error) return { action: 'signin', ...first.data };

    if (isEmailNotConfirmedError(first.error)) {
      await confirmEmailForLogin(trimmed, password);
      const retry = await supabase.auth.signInWithPassword({ email: trimmed, password });
      if (retry.error) throw retry.error;
      return { action: 'signin', ...retry.data };
    }
    if (isInvalidCredentialsError(first.error)) {
      // Same wording whether or not the email exists, so accounts can't be probed.
      const error = new Error('That email and password don’t match an account.');
      error.code = 'invalid_credentials';
      throw error;
    }
    throw first.error;
  }, [confirmEmailForLogin]);

  /** Create an account only; an email already in use is told to sign in. */
  const createAccountWithEmail = useCallback(async ({ email, password, displayName }) => {
    const trimmed = email.trim();
    const { data: signedUp, error: signUpError } = await supabase.auth.signUp({
      email: trimmed,
      password,
      options: { data: { display_name: displayName || undefined, ...signUpSource() } },
    });
    if (signUpError) {
      if (/already registered|already exists/i.test(signUpError.message || '')) {
        const error = new Error('You already have an account with this email.');
        error.code = 'account_exists';
        throw error;
      }
      throw signUpError;
    }
    if (signedUp.session) return { action: 'signup', ...signedUp };

    // Supabase answers an existing email with a user that has no identities.
    if ((signedUp.user?.identities?.length ?? 0) === 0) {
      const error = new Error('You already have an account with this email.');
      error.code = 'account_exists';
      throw error;
    }

    try {
      await confirmEmailForLogin(trimmed, password);
    } catch {
      return { action: 'signup', ...signedUp };
    }
    const after = await supabase.auth.signInWithPassword({ email: trimmed, password });
    if (after.error) throw after.error;
    return { action: 'signup', ...after.data };
  }, [confirmEmailForLogin]);

  const verifyEmailOtp = useCallback(async ({ email, token }) => {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'signup',
    });
    if (error) throw error;
    return data;
  }, []);

  const resendSignupOtp = useCallback(async (email) => {
    const { data, error } = await supabase.auth.resend({
      type: 'signup',
      email,
    });
    if (error) throw error;
    return data;
  }, []);

  /**
   * Emails a password-reset link (and, if the Supabase "Reset password" template
   * includes {{ .Token }}, a 6-digit code). Says nothing about whether the
   * address has an account.
   */
  const requestPasswordReset = useCallback(async (email, next = '') => {
    const redirectTo = `${window.location.origin}${ROUTES.resetPassword}${next ? `?next=${encodeURIComponent(next)}` : ''}`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (error) throw error;
  }, []);

  /** The 6-digit code from the reset email: signs in for this one purpose. */
  const verifyRecoveryCode = useCallback(async ({ email, token }) => {
    const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token: token.trim(), type: 'recovery' });
    if (error) throw error;
    setPasswordRecovery(true);
    return data;
  }, []);

  /** Sets a new password for whoever is signed in (after a reset link or code). */
  const updatePassword = useCallback(async (password) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    setPasswordRecovery(false);
    trackEvent('password_reset_completed');
  }, []);

  /**
   * Asks Supabase to move the account to a new email. Supabase emails a link to
   * both the current and the new address; the change happens once both are
   * opened (they come back to /account). Until then `user.new_email` holds it.
   */
  const requestEmailChange = useCallback(async (newEmail) => {
    const { data, error } = await supabase.auth.updateUser(
      { email: newEmail.trim() },
      { emailRedirectTo: `${window.location.origin}${ROUTES.account}` },
    );
    if (error) throw error;
    if (data?.user) setSession((s) => (s ? { ...s, user: data.user } : s));
    trackEvent('email_change_requested');
    return data?.user ?? null;
  }, []);

  /** Sends the confirmation links for a pending email change again. */
  const resendEmailChange = useCallback(async (newEmail) => {
    const { error } = await supabase.auth.resend({
      type: 'email_change',
      email: newEmail,
      options: { emailRedirectTo: `${window.location.origin}${ROUTES.account}` },
    });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await trackEvent('logout_completed');
    } catch {
      /* still sign out */
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    // The account's children and ticks stay in this browser otherwise, and the
    // signed-out page goes on showing them. Clear them, then start the app
    // afresh on Today so no screen keeps the old child in memory.
    clearAccountCache();
    try {
      sessionStorage.setItem(SIGNED_OUT_FLAG, '1');
    } catch {
      /* storage blocked: the clear above still ran */
    }
    window.location.replace('/');
  }, []);

  const updateDisplayName = useCallback(async (displayName) => {
    if (!session?.user) throw new Error('Not signed in');
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: displayName, updated_at: new Date().toISOString() })
      .eq('id', session.user.id);
    if (error) throw error;
    setProfile((prev) => (prev ? { ...prev, display_name: displayName } : prev));
  }, [session]);

  const redeemPromoCode = useCallback(async (code) => {
    const { data, error } = await supabase.rpc('redeem_promo_code', { p_code: code });
    if (error) throw error;
    if (session?.user) await refreshProfile(session.user.id);
    return data;
  }, [session, refreshProfile]);

  const isAdmin = profile?.role === 'admin';
  const isStaff = profile?.role === 'admin' || profile?.role === 'support';

  const serverPremium = isPremiumActive(membership);
  const localPremium = useMemo(() => {
    if (session?.user) return false;
    return readLocalPremium().active;
  }, [session, localPremiumTick]);

  const isPremium = session?.user ? serverPremium : localPremium;
  // Promo opens Plus features without changing paid membership.
  const isPlus = PLUS_PROMO_OPEN || isPremium;

  const startLocalTrial = useCallback(() => {
    const ends = new Date();
    ends.setDate(ends.getDate() + PLANS.plus.trialDays);
    localStorage.setItem(PREMIUM_STORAGE_KEY, JSON.stringify({
      tier: 'plus',
      trialEndsAt: ends.toISOString(),
    }));
    setLocalPremiumTick((t) => t + 1);
    trackEvent('trial_started');
  }, []);

  const value = useMemo(() => ({
    session,
    user: session?.user ?? null,
    profile,
    membership,
    loading,
    profileLoading,
    isPremium,
    isPlus,
    isAdmin,
    isStaff,
    signUp,
    signIn,
    signInWithEmail,
    createAccountWithEmail,
    verifyEmailOtp,
    resendSignupOtp,
    passwordRecovery,
    requestPasswordReset,
    verifyRecoveryCode,
    updatePassword,
    requestEmailChange,
    resendEmailChange,
    signOut,
    updateDisplayName,
    redeemPromoCode,
    refreshProfile,
    startLocalTrial,
  }), [
    session, profile, membership, loading, profileLoading, isPremium, isPlus, isAdmin, isStaff,
    signUp, signIn, signInWithEmail, createAccountWithEmail, verifyEmailOtp, resendSignupOtp, signOut,
    passwordRecovery, requestPasswordReset, verifyRecoveryCode, updatePassword, requestEmailChange, resendEmailChange,
    updateDisplayName, redeemPromoCode, refreshProfile, startLocalTrial,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

/** Membership-focused alias used by PremiumGate / Premium page */
export function useMembership() {
  const auth = useAuth();
  return {
    isPremium: auth.isPremium,
    membership: auth.membership,
    user: auth.user,
    loading: auth.loading,
    redeemPromoCode: auth.redeemPromoCode,
    startLocalTrial: auth.startLocalTrial,
    refreshProfile: auth.refreshProfile,
  };
}
