import { describe, expect, it } from 'vitest';
import { resetErrorText } from './passwordReset';

describe('password reset errors', () => {
  it('says Supabase errors plainly', () => {
    expect(resetErrorText({ code: 'over_email_send_rate_limit', message: 'email rate limit exceeded' })).toMatch(/Too many reset emails/);
    expect(resetErrorText({ message: 'For security purposes, you can only request this after 42 seconds.' })).toMatch(/Too many reset emails/);
    expect(resetErrorText({ code: 'otp_expired', message: 'Token has expired or is invalid' })).toMatch(/expired or is not right/);
    expect(resetErrorText({ code: 'same_password', message: 'New password should be different from the old password.' })).toMatch(/not used/);
    expect(resetErrorText({ code: 'weak_password', message: 'Password should be at least 8 characters.' })).toMatch(/stronger/);
    expect(resetErrorText(null)).toMatch(/Try again/);
  });
});
