import { describe, expect, it } from 'vitest';
import {
  ACCOUNT_CACHE_KEYS,
  SIGNED_OUT_FLAG,
  clearAccountCache,
  finishSignOutCleanup,
} from './signOutCleanup';

function memoryStorage(entries = {}) {
  const map = new Map(Object.entries(entries));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    keys: () => [...map.keys()],
  };
}

describe('sign-out cleanup', () => {
  it('removes the child and their tracking, keeps device choices', () => {
    const local = memoryStorage({
      babyBirthDate: '2026-05-01',
      babyName: 'Aarav',
      yarntrailsActiveChildId: 'child-2',
      babyMilestoneChecks: '{"m1":true}',
      babyVaccineRecords: '{}',
      'yarntrails-cookie-consent': 'all',
      yarntrailsPendingWrites: '{}',
      yarntrailsCloudMerged: '{}',
    });
    clearAccountCache(local);
    expect(local.keys().sort()).toEqual([
      'yarntrails-cookie-consent',
      'yarntrailsCloudMerged',
      'yarntrailsPendingWrites',
    ]);
  });

  it('lists the child identity keys', () => {
    expect(ACCOUNT_CACHE_KEYS).toEqual(
      expect.arrayContaining(['babyBirthDate', 'babyName', 'yarntrailsActiveChildId']),
    );
  });

  it('clears again on the next load only after a sign-out', () => {
    const local = memoryStorage({ babyName: 'Aarav' });
    const session = memoryStorage();
    expect(finishSignOutCleanup(local, session)).toBe(false);
    expect(local.getItem('babyName')).toBe('Aarav');

    session.setItem(SIGNED_OUT_FLAG, '1');
    expect(finishSignOutCleanup(local, session)).toBe(true);
    expect(local.getItem('babyName')).toBeNull();
    expect(session.getItem(SIGNED_OUT_FLAG)).toBeNull();
  });
});
