import { INR_PRICE_ANCHOR, SKU_LABELS } from '../constants/premium';
import { checkoutRequestInit } from './checkoutAuth';
import { supabase } from './supabaseClient';

/** Public payee. Not a secret. */
export const UPI_ID = '9509340191@ptaxis';

export const UPI_PAYEE_NAME = 'Yarn Trails';

/** WhatsApp for the same number as the UPI id, with the India country code. */
export const UPI_WHATSAPP = '919509340191';

const SKU_AMOUNT = {
  plus_monthly: INR_PRICE_ANCHOR.priceMonthly,
  plus_annual: INR_PRICE_ANCHOR.priceAnnual,
  first_year_bundle: INR_PRICE_ANCHOR.priceBundle,
  gift_subscription: INR_PRICE_ANCHOR.priceGift,
};

/**
 * UPI link for a server-side amount and note.
 * Amount is whole rupees. The caller must pass the amount from the claim, not a typed price.
 * @param {{ amountInr: number, note: string }} claim
 */
export function upiPayLink({ amountInr, note }) {
  const amount = Number(amountInr);
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error('Amount must be whole rupees');
  }
  if (!note) throw new Error('Payment note is required');
  const query = [
    ['pa', UPI_ID],
    ['pn', UPI_PAYEE_NAME],
    ['am', String(amount)],
    ['cu', 'INR'],
    ['tn', note],
  ].map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join('&');
  return `upi://pay?${query}`;
}

/**
 * The QR and the page use only the amount the server stored.
 * @param {Record<string, unknown>} row
 */
export function viewUpiClaim(row) {
  if (row?.amount_inr == null || !row.note) {
    throw new Error('Payment amount is missing');
  }
  const amountInr = Number(row.amount_inr);
  const note = String(row.note);
  return {
    id: row.id,
    sku: row.sku,
    amountInr,
    note,
    status: row.status,
    fresh: row.fresh === true,
    link: upiPayLink({ amountInr, note }),
  };
}

/** @param {{ amountInr: number, note: string, sku?: string, email?: string }} claim */
export function upiClaimMessage({ amountInr, note, sku, email }) {
  const plan = SKU_LABELS[sku] || sku || 'Plus';
  const who = email ? ` From ${email}.` : '';
  return `Yarn Trails Plus payment. ${plan}. ₹${amountInr}. Note ${note}.${who}`;
}

/** @param {string} message */
export function upiWhatsappUrl(message) {
  return `https://wa.me/${UPI_WHATSAPP}?text=${encodeURIComponent(message)}`;
}

function rowsFromRpc(data) {
  const list = Array.isArray(data) ? data : [];
  return list.map(viewUpiClaim);
}

export async function claimUpiPayment(sku) {
  if (!SKU_AMOUNT[sku]) throw new Error('Unknown plan');
  const { data, error } = await supabase.rpc('claim_upi_payment', { p_sku: sku });
  if (error) throw new Error(error.message);
  return viewUpiClaim(data);
}

export async function listMyUpiPayments() {
  const { data, error } = await supabase.rpc('my_upi_payments');
  if (error) throw new Error(error.message);
  return rowsFromRpc(data);
}

export async function submitUpiPayment(id) {
  const { data, error } = await supabase.rpc('submit_upi_payment', { p_id: id });
  if (error) throw new Error(error.message);
  return viewUpiClaim(data);
}

/**
 * Email Yarn Trails and open WhatsApp with the note.
 * Mail failure does not undo the claim. Pass a window opened in the click,
 * before any await, so the browser still allows it.
 * @param {{ id: string, amountInr: number, note: string, sku?: string }} claim
 * @param {Window | null} popup
 */
export async function notifyUpiClaim(claim, popup) {
  const { headers, email } = await checkoutRequestInit();
  const message = upiClaimMessage({ ...claim, email });
  const whatsappUrl = upiWhatsappUrl(message);
  let emailed = false;
  try {
    const res = await fetch('/api/upi-claim-notice', {
      method: 'POST',
      headers,
      body: JSON.stringify({ id: claim.id }),
    });
    const body = await res.json().catch(() => ({}));
    emailed = res.ok && body.emailed === true;
  } catch {
    // WhatsApp still carries the note when mail cannot be sent.
  }
  if (popup) {
    popup.location.replace(whatsappUrl);
  }
  return { emailed, whatsappUrl };
}
