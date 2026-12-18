export const MIN_PASSWORD = 8;

/** Supabase's password-reset errors, said plainly (src/pages/PasswordReset.jsx). */
export function resetErrorText(error) {
  const msg = String(error?.message || '');
  const code = String(error?.code || '');
  if (code === 'over_email_send_rate_limit' || /rate limit|too many|security purposes/i.test(msg)) {
    return 'Too many reset emails in a short time. Wait a few minutes, then try again.';
  }
  if (code === 'same_password' || /should be different/i.test(msg)) return 'Choose a password you have not used for this account before.';
  if (code === 'weak_password' || /weak|at least \d+ characters/i.test(msg)) return `Choose a stronger password: at least ${MIN_PASSWORD} characters.`;
  if (code === 'otp_expired' || /expired|invalid|token/i.test(msg)) return 'That code has expired or is not right. Ask for a new email.';
  return msg || 'Something went wrong. Try again.';
}
