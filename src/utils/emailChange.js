/**
 * Changing the account's email (Account → You → Change email).
 *
 * Supabase sends a link to the current and to the new address; both must be
 * opened. Each link comes back to /account with a note in the address hash:
 * - the first one:  #message=Confirmation link accepted. Please proceed to confirm link sent to the other email
 * - the second one: #access_token=…&type=email_change (the change is done)
 * - a used or old link: #error=…&error_description=…
 */

/** What the address hash says about an email change, or null when it says nothing about one. */
export function emailChangeNotice(hash) {
  const raw = String(hash || '').replace(/^#/, '');
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  const message = params.get('message') || '';
  if (/confirm link sent to the other email/i.test(message)) return { kind: 'half' };
  if (params.get('type') === 'email_change') return { kind: 'done' };
  const error = params.get('error_description') || '';
  if (error && /email/i.test(`${error} ${params.get('error_code') || ''}`)) return { kind: 'error', text: emailChangeErrorText({ message: error, code: params.get('error_code') }) };
  return null;
}

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

/** Supabase's email-change errors, said plainly. */
export function emailChangeErrorText(error) {
  const msg = String(error?.message || '');
  const code = String(error?.code || '');
  if (code === 'email_exists' || /already (been )?registered|already exists/i.test(msg)) return 'That email already has a Yarn Trails account. Use another one, or sign in to that account.';
  if (code === 'over_email_send_rate_limit' || /rate limit|too many|security purposes/i.test(msg)) return 'Too many emails in a short time. Wait a few minutes, then try again.';
  if (code === 'otp_expired' || /expired|invalid/i.test(msg)) return 'That link has expired or was already used. Ask for new links below.';
  if (code === 'email_address_invalid' || /invalid.*email|email.*invalid/i.test(msg)) return 'That email does not look right.';
  return msg || 'Something went wrong. Try again.';
}
