import { describe, expect, it } from 'vitest';
import { summarizeNextVaccines } from './vaccines';

const SCHEDULE = [
  { id: 'birth', name: 'BCG', dueMonth: 0 },
  { id: 'six-weeks', name: 'DTwP', dueMonth: 1.5 },
  { id: 'flu-1', name: 'Influenza', dueMonth: 6, maxMonth: 9 },
  { id: 'mr', name: 'Measles-Rubella', dueMonth: 9 },
  { id: 'je', name: 'Japanese Encephalitis', dueMonth: 9 },
];

describe('summarizeNextVaccines', () => {
  it('separates doses in their window, the next month, and unlogged earlier doses', () => {
    const summary = summarizeNextVaccines(SCHEDULE, {}, 6);
    expect(summary.dueNow.map((v) => v.id)).toEqual(['flu-1']);
    expect(summary.next.month).toBe(9);
    expect(summary.next.items.map((v) => v.id)).toEqual(['je', 'mr']);
    expect(summary.unlogged).toBe(2);
    expect(summary.complete).toBe(false);
  });

  it('leaves out doses that are recorded as done or skipped', () => {
    const records = { birth: { status: 'done' }, 'six-weeks': { status: 'skipped' }, 'flu-1': { status: 'done' } };
    const summary = summarizeNextVaccines(SCHEDULE, records, 6);
    expect(summary.dueNow).toEqual([]);
    expect(summary.unlogged).toBe(0);
    expect(summary.next.month).toBe(9);
  });

  it('reports a finished schedule', () => {
    const records = Object.fromEntries(SCHEDULE.map((v) => [v.id, { status: 'done' }]));
    const summary = summarizeNextVaccines(SCHEDULE, records, 12);
    expect(summary.complete).toBe(true);
    expect(summary.next).toBeNull();
  });

  it('handles an empty schedule', () => {
    expect(summarizeNextVaccines([], {}, 3)).toEqual({ dueNow: [], next: null, unlogged: 0, complete: false });
  });
});
