import { supabase } from './supabaseClient.js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

/**
 * Why a server function did not answer. `code` is what the app acts on:
 * `signed_out`, `offline`, `off` (the function or its key is not set up),
 * or the function's own code, such as `voice_not_ready`.
 */
export class EdgeError extends Error {
  constructor(code, message = '', status = 0) {
    super(message || code);
    this.name = 'EdgeError';
    this.code = code;
    this.status = status;
  }
}

/** Codes that mean "this service is not set up", whatever the function called it. */
const OFF_CODES = new Set(['writer_off', 'voice_off']);

/** The code to act on, from a function's reply. */
export function edgeErrorCode(status, info = {}) {
  if (status === 401 || info.code === 'signed_out') return 'signed_out';
  if (status === 404 && (!info.code || info.code === 'NOT_FOUND')) return 'off';
  if (OFF_CODES.has(info.code)) return 'off';
  return info.code || 'failed';
}

/**
 * Call a Supabase function as the signed-in parent. Unlike the client
 * library's `invoke`, this returns sound as sound (the library reads
 * `audio/mpeg` as text), and always says why a call failed.
 *
 * @param {string} name
 * @param {object} body
 * @param {{ as?: 'json'|'blob'|'response', signal?: AbortSignal }} [options]
 */
export async function callEdge(name, body, { as = 'json', signal } = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) throw new EdgeError('signed_out', 'Sign in first.', 401);

  let res;
  try {
    res = await fetch(`${supabaseUrl}/functions/v1/${name}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: supabaseAnonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body || {}),
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new EdgeError('offline', 'You seem to be offline.', 0);
  }

  if (!res.ok) {
    const info = await res.json().catch(() => ({}));
    throw new EdgeError(edgeErrorCode(res.status, info), info.message || '', res.status);
  }
  // 'response' hands back the answer unread, for sound that is played as it arrives.
  if (as === 'response') return res;
  return as === 'blob' ? res.blob() : res.json();
}

export default callEdge;
