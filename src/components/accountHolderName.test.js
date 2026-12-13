import { describe, expect, it } from 'vitest';
import { accountHolderName } from './HeaderMobileActions';

describe('accountHolderName', () => {
  it('uses the saved display name', () => {
    expect(accountHolderName({ display_name: ' Coral Badaya ' }, { email: 'a@b.com' })).toBe('Coral Badaya');
  });

  it('uses the email name until a display name is saved', () => {
    expect(accountHolderName({ display_name: '  ' }, { email: 'mohit@example.com' })).toBe('mohit');
  });

  it('stays Account when the person has no name yet', () => {
    expect(accountHolderName(null, {})).toBe('Account');
  });
});
