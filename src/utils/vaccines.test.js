import { describe, expect, it } from 'vitest';
import { computeVaccineStats, getVaccineDueState, loggedThroughMonth, summarizeNextVaccines } from './vaccines';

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

describe('unlogged vs overdue (plan P0-6)', () => {
  // dueMonth: 0 birth, 1.5 six weeks, 6 six months; maxMonth = due unless given
  const schedule = [
    { id: 'birth', name: 'Birth', dueMonth: 0 },
    { id: 'w6', name: 'Six weeks', dueMonth: 1.5 },
    { id: 'm6', name: 'Six months', dueMonth: 6, maxMonth: 7 },
    { id: 'm9', name: 'Nine months', dueMonth: 9 },
  ];

  it('calls past doses "not logged" when nothing has been logged', () => {
    expect(computeVaccineStats(schedule, {}, 6.05)).toMatchObject({ unlogged: 2, overdue: 0, due: 1, upcoming: 1 });
  });

  it('calls a gap overdue once a later dose is logged', () => {
    const records = { w6: { status: 'done' } };
    expect(computeVaccineStats(schedule, records, 6.05)).toMatchObject({ done: 1, overdue: 1, unlogged: 0, due: 1 });
  });

  it('knows how far the parent has logged', () => {
    expect(loggedThroughMonth(schedule, {})).toBe(-1);
    expect(loggedThroughMonth(schedule, { m6: { status: 'skipped' } })).toBe(6);
  });

  it('keeps the old meaning when no logging context is given', () => {
    expect(getVaccineDueState(schedule[0], 6, undefined)).toBe('overdue');
  });
});
