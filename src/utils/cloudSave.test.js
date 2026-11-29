import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PENDING_WRITES_KEY,
  addPending,
  clearPending,
  clearSaveFailure,
  readPending,
  runCloudWrite,
  subscribeSaveStatus,
} from './cloudSave';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

beforeEach(() => {
  globalThis.localStorage = memoryStorage();
  clearSaveFailure();
});

afterEach(() => {
  delete globalThis.localStorage;
});

describe('runCloudWrite', () => {
  it('sends the write and reports success', async () => {
    const write = vi.fn(async () => ({ error: null, data: 1 }));
    await expect(runCloudWrite(write, { delayMs: 0 })).resolves.toEqual({ ok: true, data: 1 });
    expect(write).toHaveBeenCalledTimes(1);
  });

  it('retries once, then tells the person, with a retry', async () => {
    const write = vi.fn(async () => ({ error: { message: 'offline' } }));
    const notices = [];
    const stop = subscribeSaveStatus((n) => notices.push(n));
    const result = await runCloudWrite(write, { delayMs: 0, failMessage: "Couldn't save your tick." });
    stop();
    expect(result.ok).toBe(false);
    expect(write).toHaveBeenCalledTimes(2);
    expect(notices.at(-1)).toMatchObject({ message: "Couldn't save your tick." });
    expect(typeof notices.at(-1).retry).toBe('function');
  });

  it('recovers on the retry and clears an earlier notice', async () => {
    let calls = 0;
    const write = async () => { calls += 1; return calls === 1 ? { error: { message: 'blip' } } : { error: null }; };
    const notices = [];
    const stop = subscribeSaveStatus((n) => notices.push(n));
    await runCloudWrite(async () => ({ error: { message: 'x' } }), { delayMs: 0, retries: 0 });
    expect(notices.at(-1)).not.toBeNull();
    await expect(runCloudWrite(write, { delayMs: 0 })).resolves.toMatchObject({ ok: true });
    stop();
    expect(notices.at(-1)).toBeNull();
  });

  it('treats a thrown error like a failed write', async () => {
    const result = await runCloudWrite(async () => { throw new Error('boom'); }, { delayMs: 0, retries: 0, silent: true });
    expect(result.ok).toBe(false);
  });
});

describe('pending queue', () => {
  it('keeps changes per domain and child, latest value winning', () => {
    addPending('milestones', 'mia', { 'p6-1': true });
    addPending('milestones', 'mia', { 'p6-1': false, 'p6-2': true });
    addPending('milestones', 'leo', { 'p1-1': true });
    expect(readPending('milestones', 'mia')).toEqual({ 'p6-1': false, 'p6-2': true });
    expect(readPending('milestones', 'leo')).toEqual({ 'p1-1': true });
    expect(readPending('shopping', 'mia')).toEqual({});
  });

  it('clears only what was confirmed, keeping a key changed in flight', () => {
    addPending('milestones', 'mia', { a: true, b: true });
    const sent = readPending('milestones', 'mia');
    addPending('milestones', 'mia', { b: false });
    clearPending('milestones', 'mia', sent);
    expect(readPending('milestones', 'mia')).toEqual({ b: false });
    clearPending('milestones', 'mia', { b: false });
    expect(localStorage.getItem(PENDING_WRITES_KEY)).toBeNull();
  });

  it('ignores a missing child id', () => {
    addPending('milestones', null, { a: true });
    expect(readPending('milestones', null)).toEqual({});
  });
});
