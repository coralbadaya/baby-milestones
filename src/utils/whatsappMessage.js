import { GIFTS_SITE_URL, WHATSAPP_URL } from '../constants/brand.js';

/** "Hi Yarn Trails, this is Asha. ", or just the greeting when there is no name. */
function hello(name) {
  const clean = String(name || '').trim();
  return clean && clean !== 'Account' ? `Hi Yarn Trails, this is ${clean}. ` : 'Hi Yarn Trails, ';
}

/**
 * Ready-made openings for a WhatsApp message. The parent can change any word before sending.
 * The same four, in the same words, are on book.yarntrails.com and gifts.yarntrails.com
 * (src/lib/whatsapp.ts in the studio repo): change both.
 */
export const WHATSAPP_PRESETS = [
  {
    key: 'order',
    label: 'An order',
    text: (name) => `${hello(name)}I have a question about my order.`,
  },
  {
    key: 'gift',
    label: 'A gift box',
    text: (name) => `${hello(name)}I would like help choosing a gift box.`,
  },
  {
    key: 'album',
    label: 'The Album',
    text: (name) => `${hello(name)}I need help with my baby's Album.`,
  },
  {
    key: 'other',
    label: 'Something else',
    text: (name) => `${hello(name)}`,
  },
];

/**
 * Which message opens first, from where the sheet was opened. On yarntrails.com
 * it is the order question, as it has always been, except on the Album's own
 * pages, where a question is most likely about the Album.
 */
export function defaultPresetKey(pathname = '') {
  const path = String(pathname || '');
  if (path === '/baby/book' || path.startsWith('/baby/book/') || path.startsWith('/book/')) return 'album';
  return 'order';
}

/** The presets with the one for this page first. */
export function presetsFor(pathname = '') {
  const first = defaultPresetKey(pathname);
  return [...WHATSAPP_PRESETS].sort((a, b) => (a.key === first ? -1 : b.key === first ? 1 : 0));
}

/** A wa.me link that opens WhatsApp with the message typed in, ready to send. */
export function whatsappLink(message) {
  const text = String(message || '').trim();
  return text ? `${WHATSAPP_URL}?text=${encodeURIComponent(text)}` : WHATSAPP_URL;
}

/** The cart is kept by the gift shop: this opens it there with the cart drawer showing. */
export const CART_URL = `${GIFTS_SITE_URL}/?cart=open`;
