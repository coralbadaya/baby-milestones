import { describe, expect, it } from 'vitest';
import { CART_URL, WHATSAPP_PRESETS, defaultPresetKey, presetsFor, whatsappLink } from './whatsappMessage.js';
import { countFromAnswer } from './sharedCart.js';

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

  it('sends Cart to the gift shop, with the cart open', () => {
    expect(CART_URL).toBe('https://gifts.yarntrails.com/?cart=open');
  });

  it('opens with the order question, and with the Album one on Album pages', () => {
    expect(defaultPresetKey('/')).toBe('order');
    expect(defaultPresetKey('/guides')).toBe('order');
    expect(defaultPresetKey('/baby/book')).toBe('album');
    expect(defaultPresetKey('/baby/book/stories')).toBe('album');
    expect(defaultPresetKey('/book/voice-invite/x')).toBe('album');
    expect(defaultPresetKey('/baby/bookish')).toBe('order');
  });

  it('lists the page’s own question first and keeps all four', () => {
    expect(presetsFor('/baby/book').map((p) => p.key)).toEqual(['album', 'order', 'gift', 'other']);
    expect(presetsFor('/').map((p) => p.key)).toEqual(['order', 'gift', 'album', 'other']);
  });

  it('reads the cart count from the shop’s answer', () => {
    expect(countFromAnswer({ count: 3, items: [] })).toBe(3);
    expect(countFromAnswer({ count: 0 })).toBe(0);
    expect(countFromAnswer({ error: 'off' })).toBe(null);
    expect(countFromAnswer(null)).toBe(null);
  });
});
