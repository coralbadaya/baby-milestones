import { GIFTS_SITE_URL, WHATSAPP_URL } from '../constants/brand.js';

/** "Hi Yarn Trails, this is Asha. ", or just the greeting when there is no name. */
function hello(name) {
  const clean = String(name || '').trim();
  return clean && clean !== 'Account' ? `Hi Yarn Trails, this is ${clean}. ` : 'Hi Yarn Trails, ';
}

/** Ready-made openings for a WhatsApp message. The parent can change any word before sending. */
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

/** A wa.me link that opens WhatsApp with the message typed in, ready to send. */
export function whatsappLink(message) {
  const text = String(message || '').trim();
  return text ? `${WHATSAPP_URL}?text=${encodeURIComponent(text)}` : WHATSAPP_URL;
}

export const CART_URL = `${GIFTS_SITE_URL}/`;
