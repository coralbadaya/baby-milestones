import { describe, expect, it } from 'vitest';
import { emailChangeErrorText, emailChangeNotice, isEmail } from './emailChange';

describe('changing the email', () => {
  it('reads what each confirmation link brings back', () => {
    expect(emailChangeNotice('#message=Confirmation+link+accepted.+Please+proceed+to+confirm+link+sent+to+the+other+email')).toEqual({ kind: 'half' });
    expect(emailChangeNotice('#access_token=abc&refresh_token=def&type=email_change')).toEqual({ kind: 'done' });
    expect(emailChangeNotice('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired').kind).toBe('error');
    expect(emailChangeNotice('#access_token=abc&type=recovery')).toBeNull();
    expect(emailChangeNotice('')).toBeNull();
  });

  it('says errors plainly', () => {
    expect(emailChangeErrorText({ code: 'email_exists', message: 'A user with this email address has already been registered' })).toMatch(/already has a Yarn Trails account/);
    expect(emailChangeErrorText({ message: 'For security purposes, you can only request this after 30 seconds.' })).toMatch(/Too many emails/);
    expect(emailChangeErrorText({ code: 'otp_expired', message: 'Email link is invalid or has expired' })).toMatch(/expired/);
  });

  it('checks the address', () => {
    expect(isEmail(' mum@example.com ')).toBe(true);
    expect(isEmail('mum@example')).toBe(false);
  });
});
