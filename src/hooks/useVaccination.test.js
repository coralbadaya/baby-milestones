import { describe, expect, it } from 'vitest';
import { applyPendingDoses, changedDoses } from './useVaccination';

describe('vaccine dose queue', () => {
  const before = { india: { bcg: { status: 'done', date: '2026-06-01' }, opv0: { status: 'pending' } } };

  it('finds only the doses that changed', () => {
    const after = { india: { ...before.india, opv0: { status: 'done', date: '2026-06-02' } }, cdc: { hepb1: { status: 'done' } } };
    expect(changedDoses(before, after)).toEqual({
      'india|opv0': { status: 'done', date: '2026-06-02' },
      'cdc|hepb1': { status: 'done' },
    });
    expect(changedDoses(before, before)).toEqual({});
  });

  it('lays queued doses over what the database returned', () => {
    const cloud = { india: { bcg: { status: 'done', date: '2026-06-01' } } };
    expect(applyPendingDoses(cloud, { 'india|opv0': { status: 'done' } })).toEqual({
      india: { bcg: { status: 'done', date: '2026-06-01' }, opv0: { status: 'done' } },
    });
  });
});
