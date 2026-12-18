/**
 * Admin → Shop: carts and orders from book.yarntrails.com and gifts.yarntrails.com
 * (the Lullabook repo, worker/shop.ts). Read through admin_* functions in
 * supabase/migrations/20261218120000_shop_cart_orders.sql.
 */

export const ORDER_STATUSES = ['placed', 'paid_claimed', 'paid', 'packing', 'sent', 'cancelled'];

export const ORDER_STATUS_LABELS = {
  placed: 'Waiting for payment',
  paid_claimed: 'Says paid: check UPI',
  paid: 'Paid',
  packing: 'Packing',
  sent: 'Sent',
  cancelled: 'Cancelled',
};

/** AdminBadge variant for each status. */
export const ORDER_STATUS_BADGE = {
  placed: 'draft',
  paid_claimed: 'warning',
  paid: 'active',
  packing: 'scheduled',
  sent: 'sent',
  cancelled: 'cancelled',
};

/**
 * The steps an admin may take from a status, in the order the buttons show.
 * Must match public.shop_order_next_ok in the migration.
 */
const NEXT = {
  placed: [['paid', 'Mark paid'], ['cancelled', 'Cancel']],
  paid_claimed: [['paid', 'Money arrived: mark paid'], ['placed', 'Not received'], ['cancelled', 'Cancel']],
  paid: [['packing', 'Start packing'], ['cancelled', 'Cancel']],
  packing: [['sent', 'Mark sent'], ['cancelled', 'Cancel']],
  sent: [],
  cancelled: [],
};

export function nextSteps(status) {
  return (NEXT[status] || []).map(([to, label]) => ({ to, label }));
}

export const CART_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'signed_in', label: 'Signed in' },
  { value: 'guest', label: 'Guests' },
  { value: 'stale', label: 'No change for 3 days' },
];

/** One line per thing in a cart or order: "2 × First year gift box for Maya". */
export function itemLines(items) {
  if (!Array.isArray(items)) return [];
  return items.map((item) => {
    const qty = Number(item?.qty) > 1 ? `${Number(item.qty)} × ` : '';
    return `${qty}${item?.name || (item?.kind === 'print' ? 'Printed album' : 'Gift box')}`;
  });
}

/** The address as it goes on the parcel. */
export function parcelAddress(order) {
  if (!order) return '';
  return [order.ship_to, order.address, `${order.city || ''}, ${order.state || ''} ${order.pin || ''}`.trim()].filter(Boolean).join('\n');
}

export const SITE_LABELS = { book: 'book.', gifts: 'gifts.' };
