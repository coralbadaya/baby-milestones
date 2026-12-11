import { describe, expect, it } from 'vitest';
import { corsHeadersFor } from '../../api/auth-confirm-email.js';

describe('who may call /api/auth-confirm-email from another site', () => {
  it('lets Lullabook in', () => {
    expect(corsHeadersFor('https://book.yarntrails.com')?.['Access-Control-Allow-Origin']).toBe('https://book.yarntrails.com');
  });

  it('lets nobody else in', () => {
    expect(corsHeadersFor('https://evil.example')).toBeNull();
    expect(corsHeadersFor('http://book.yarntrails.com')).toBeNull();
    expect(corsHeadersFor('https://book.yarntrails.com.evil.example')).toBeNull();
    expect(corsHeadersFor('')).toBeNull();
    expect(corsHeadersFor(undefined)).toBeNull();
  });

  it('takes extra origins from the setting', () => {
    expect(corsHeadersFor('http://book.lvh.me:5280', new Set(['http://book.lvh.me:5280']))).not.toBeNull();
  });
});
