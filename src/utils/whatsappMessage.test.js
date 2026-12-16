import { describe, expect, it } from 'vitest';
import { CART_URL, WHATSAPP_PRESETS, whatsappLink } from './whatsappMessage.js';

describe('whatsappMessage', () => {
  it('puts the edited words into the WhatsApp link', () => {
    expect(whatsappLink('Hi & bye?')).toBe('https://wa.me/916377277320?text=Hi%20%26%20bye%3F');
  });

  it('opens a plain chat when the message is empty', () => {
    expect(whatsappLink('   ')).toBe('https://wa.me/916377277320');
  });

  it('greets by name, and without one when only the fallback is known', () => {
    const order = WHATSAPP_PRESETS[0];
    expect(order.text('Asha')).toBe('Hi Yarn Trails, this is Asha. I have a question about my order.');
    expect(order.text('Account')).toBe('Hi Yarn Trails, I have a question about my order.');
  });

  it('sends Cart to the gift shop', () => {
    expect(CART_URL).toBe('https://gifts.yarntrails.com/');
  });
});
