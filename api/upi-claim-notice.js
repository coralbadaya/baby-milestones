/**
 * POST /api/upi-claim-notice — email Yarn Trails when a parent says they paid.
 * The claim must already be pending and belong to the signed-in user.
 * WhatsApp is opened in the browser; this route only sends the mail.
 */
import { createClient } from '@supabase/supabase-js';
import { SKU_LABELS } from '../src/constants/premium.js';
import { getUserFromRequest } from '../src/utils/apiAuth.js';

const NOTIFY_TO = 'hello@yarntrails.com';

function env(name) {
  return globalThis.process?.env?.[name];
}

async function getSupabaseAdmin() {
  const url = env('SUPABASE_URL') || env('VITE_SUPABASE_URL');
  const key = env('SUPABASE_SERVICE_ROLE_KEY') || env('SUPABASE_SECRET_KEY');
  if (!url || !key) return null;
  if (typeof WebSocket === 'undefined') {
    const { default: ws } = await import('ws');
    return createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      realtime: { transport: ws },
    });
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function sendMail({ to, subject, text }) {
  const apiKey = env('RESEND_API_KEY');
  if (!apiKey) return false;
  const from = env('NEWSLETTER_FROM') || 'Yarn Trails <hello@yarntrails.com>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text,
    }),
  });
  return res.ok;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const supabase = await getSupabaseAdmin();
  if (!supabase) {
    res.status(200).json({ emailed: false });
    return;
  }

  const user = await getUserFromRequest(supabase, req);
  if (!user?.id) {
    res.status(401).json({ error: 'Sign in required' });
    return;
  }

  const id = req.body?.id;
  if (!id) {
    res.status(400).json({ error: 'Missing claim' });
    return;
  }

  const { data: row, error } = await supabase
    .from('upi_payments')
    .select('id, sku, amount_inr, note, status, user_id')
    .eq('id', id)
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .maybeSingle();

  if (error || !row) {
    res.status(404).json({ error: 'Claim not found' });
    return;
  }

  const plan = SKU_LABELS[row.sku] || row.sku;
  const to = env('UPI_NOTIFY_EMAIL') || NOTIFY_TO;
  const text = [
    'A parent says they paid by UPI.',
    `Plan: ${plan}`,
    `Amount: ₹${row.amount_inr}`,
    `Note: ${row.note}`,
    `From: ${user.email || row.user_id}`,
    'Approve or reject the claim on the billing page.',
  ].join('\n');

  let emailed = false;
  try {
    emailed = await sendMail({
      to,
      subject: `UPI payment claimed — ₹${row.amount_inr} — ${row.note}`,
      text,
    });
  } catch {
    // The claim is already saved. Mail is a notice, not the payment.
  }

  res.status(200).json({ emailed });
}
