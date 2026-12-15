import { describe, expect, it } from 'vitest';
import { AI_DAILY_LIMITS, aiDailyLimit, aiLimitMessage, aiLimitResetsAt, readAllowance } from './aiAllowance.js';

describe('aiDailyLimit', () => {
  it('has a default for every kind of use', () => {
    expect(Object.keys(AI_DAILY_LIMITS)).toEqual(['story', 'narration', 'voice', 'idea']);
    expect(aiDailyLimit('story')).toBe(10);
    expect(aiDailyLimit('narration')).toBe(150);
    expect(aiDailyLimit('voice')).toBe(3);
    expect(aiDailyLimit('idea')).toBe(20);
  });

  it('takes a setting when there is a sensible one', () => {
    const read = (name) => ({ STORY_DAILY_LIMIT: '25', VOICE_DAILY_LIMIT: '0', NARRATION_DAILY_LIMIT: ' ' }[name]);
    expect(aiDailyLimit('story', read)).toBe(25);
    expect(aiDailyLimit('voice', read)).toBe(0);
    expect(aiDailyLimit('narration', read)).toBe(150);
    expect(aiDailyLimit('idea', read)).toBe(20);
  });

  it('ignores a setting that is not a whole number from 0 up', () => {
    for (const bad of ['-1', '2.5', 'lots', '1e9', 'NaN']) {
      expect(aiDailyLimit('story', () => bad)).toBe(10);
    }
  });

  it('gives nothing to a use it does not know', () => {
    expect(aiDailyLimit('poems')).toBe(0);
  });
});

describe('aiLimitResetsAt', () => {
  it('is the next midnight, UTC', () => {
    expect(aiLimitResetsAt(new Date('2026-12-15T18:40:00Z'))).toBe('2026-12-16T00:00:00.000Z');
    expect(aiLimitResetsAt(new Date('2026-12-31T23:59:59Z'))).toBe('2027-01-01T00:00:00.000Z');
  });
});

describe('aiLimitMessage', () => {
  it('says what was reached and what still works', () => {
    expect(aiLimitMessage('story', 10)).toMatch(/10 stories written today/);
    expect(aiLimitMessage('story', 1)).toMatch(/1 story written today/);
    expect(aiLimitMessage('narration', 150)).toMatch(/already heard still play/);
    expect(aiLimitMessage('voice', 3)).toMatch(/3 times a day/);
    expect(aiLimitMessage('idea', 20)).toMatch(/20 special pages today/);
  });
});

describe('readAllowance', () => {
  it('follows a clear answer', () => {
    expect(readAllowance({ data: { allowed: true, used: 4, limit: 10 } }, 10)).toEqual({ allowed: true, used: 4, limit: 10, enforced: true });
    expect(readAllowance({ data: { allowed: false, used: 10, limit: 10 } }, 10)).toEqual({ allowed: false, used: 10, limit: 10, enforced: true });
  });

  it('lets the call through, and says so, when the counter did not answer', () => {
    const open = { allowed: true, used: null, limit: 10, enforced: false };
    expect(readAllowance({ error: { code: 'PGRST202', message: 'no such function' } }, 10)).toEqual(open);
    expect(readAllowance({ data: null }, 10)).toEqual(open);
    expect(readAllowance({ data: { allowed: 'yes' } }, 10)).toEqual(open);
    expect(readAllowance(undefined, 10)).toEqual(open);
  });
});
