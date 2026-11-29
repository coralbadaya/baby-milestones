/**
 * Writing to Supabase reliably.
 *
 * A Supabase query (`supabase.from(...).upsert(...)`, `supabase.rpc(...)`) is
 * lazy: nothing is sent until it is awaited or `.then` is called. Writes that
 * were fired and forgotten never reached the database, so signed-in ticks and
 * vaccine doses vanished on the next load. Every write goes through
 * `runCloudWrite`, which sends it, checks the result, retries once, and tells
 * the person when it still fails.
 *
 * Ticks, shopping checks and vaccine doses also wait in a small queue in this
 * browser (`yarntrailsPendingWrites`) until the database confirms them, so a
 * failed or interrupted save is never wiped by the next load.
 */

export const PENDING_WRITES_KEY = 'yarntrailsPendingWrites';
const RETRY_DELAY_MS = 1200;

/* ---------- Failure notices (shown by SaveStatusToast) ---------- */

const listeners = new Set();
let current = null;

/** @param {(notice: { message: string, retry?: () => void } | null) => void} fn */
export function subscribeSaveStatus(fn) {
  listeners.add(fn);
  fn(current);
  return () => listeners.delete(fn);
}

function emit(next) {
  current = next;
  listeners.forEach((fn) => fn(current));
}

/** Tell the person a save failed, with a way to try again. */
export function reportSaveFailure(message, retry) {
  emit({ message, retry });
}

export function clearSaveFailure() {
  emit(null);
}

/* ---------- Sending ---------- */

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/**
 * Send one write, retry once, and report a failure that sticks.
 *
 * @param {() => PromiseLike<{ error?: unknown }>} write builds and returns the Supabase query
 * @param {{ failMessage?: string, retries?: number, delayMs?: number, silent?: boolean, onRetry?: () => void }} [options]
 * @returns {Promise<{ ok: boolean, error?: unknown, data?: unknown }>}
 */
export async function runCloudWrite(write, options = {}) {
  const {
    failMessage = "Couldn't save that change.",
    retries = 1,
    delayMs = RETRY_DELAY_MS,
    silent = false,
    onRetry,
  } = options;

  let lastError = null;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (attempt > 0) await wait(delayMs);
    try {
      const result = await write();
      if (!result?.error) {
        if (current && !silent) clearSaveFailure();
        return { ok: true, data: result?.data };
      }
      lastError = result.error;
    } catch (error) {
      lastError = error;
    }
  }

  if (!silent) {
    reportSaveFailure(failMessage, onRetry || (() => { runCloudWrite(write, options); }));
  }
  return { ok: false, error: lastError };
}

/* ---------- Queue of writes the database has not confirmed ---------- */

function readAll() {
  try {
    const raw = localStorage.getItem(PENDING_WRITES_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(all) {
  try {
    if (Object.keys(all).length) localStorage.setItem(PENDING_WRITES_KEY, JSON.stringify(all));
    else localStorage.removeItem(PENDING_WRITES_KEY);
  } catch {
    /* private mode: the write still goes out, it just is not queued */
  }
}

const slot = (domain, babyId) => `${domain}:${babyId}`;

/** What is still waiting for `domain` on this child, as `{ key: value }`. */
export function readPending(domain, babyId) {
  if (!babyId) return {};
  return { ...(readAll()[slot(domain, babyId)] || {}) };
}

/** Queue changes. Later changes to the same key replace earlier ones. */
export function addPending(domain, babyId, patch) {
  if (!babyId || !patch || !Object.keys(patch).length) return;
  const all = readAll();
  all[slot(domain, babyId)] = { ...(all[slot(domain, babyId)] || {}), ...patch };
  writeAll(all);
}

/**
 * Drop what the database confirmed. A key that changed again while the write
 * was in flight stays queued.
 */
export function clearPending(domain, babyId, sent) {
  if (!babyId) return;
  const all = readAll();
  const queued = all[slot(domain, babyId)];
  if (!queued) return;
  for (const [key, value] of Object.entries(sent || {})) {
    if (JSON.stringify(queued[key]) === JSON.stringify(value)) delete queued[key];
  }
  if (Object.keys(queued).length) all[slot(domain, babyId)] = queued;
  else delete all[slot(domain, babyId)];
  writeAll(all);
}
