/**
 * After a correct password, mark the Auth user confirmed so they can use
 * Yarn Trails immediately. The email code stays optional verification.
 * Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY)
 * and VITE_SUPABASE_ANON_KEY.
 */
import { createClient } from '@supabase/supabase-js';

function adminClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !service) return null;
  return createClient(url, service, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function anonClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anon = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  return createClient(url, anon, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function isNotConfirmed(error) {
  const msg = error?.message?.toLowerCase() || '';
  return msg.includes('email not confirmed') || msg.includes('not confirmed');
}

/**
 * Lullabook (book.yarntrails.com) shares these accounts and opens a new one
 * the same way, so its pages may call this too. Nothing else may.
 */
function allowedOrigins() {
  const extra = String(process.env.AUTH_CONFIRM_ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set(['https://book.yarntrails.com', ...extra]);
}

export function corsHeadersFor(origin, allowed = allowedOrigins()) {
  if (!origin || !allowed.has(origin)) return null;
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

export default async function handler(req, res) {
  const cors = corsHeadersFor(req.headers?.origin);
  if (cors) for (const [name, value] of Object.entries(cors)) res.setHeader(name, value);
  if (req.method === 'OPTIONS') {
    return res.status(cors ? 204 : 403).end();
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password || password.length < 8) {
    return res.status(400).json({ error: 'Email and password required' });
  }

  const anon = anonClient();
  const admin = adminClient();
  if (!anon || !admin) {
    return res.status(503).json({ error: 'Auth is not configured' });
  }

  const { error: signInError } = await anon.auth.signInWithPassword({ email, password });
  if (!signInError) {
    return res.status(200).json({ ok: true, already: true });
  }
  if (!isNotConfirmed(signInError)) {
    return res.status(401).json({ error: 'Could not open this account' });
  }

  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
  });
  const userId = linkData?.user?.id;
  if (linkError || !userId) {
    return res.status(401).json({ error: 'Could not open this account' });
  }

  const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
    email_confirm: true,
  });
  if (updateError) {
    return res.status(400).json({ error: updateError.message });
  }

  return res.status(200).json({ ok: true });
}
