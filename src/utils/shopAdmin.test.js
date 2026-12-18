import { describe, expect, it } from 'vitest';
import { ORDER_STATUSES, ORDER_STATUS_BADGE, ORDER_STATUS_LABELS, itemLines, nextSteps, parcelAddress } from './shopAdmin';

describe('shop admin', () => {
  it('names and colours every status', () => {
    for (const s of ORDER_STATUSES) {
      expect(ORDER_STATUS_LABELS[s]).toBeTruthy();
      expect(ORDER_STATUS_BADGE[s]).toBeTruthy();
    }
  });

  it('only offers the steps the database allows (shop_order_next_ok)', () => {
    const allowed = {
      placed: ['paid_claimed', 'paid', 'cancelled'],
      paid_claimed: ['placed', 'paid', 'cancelled'],
      paid: ['packing', 'cancelled'],
      packing: ['sent', 'cancelled'],
      sent: [],
      cancelled: [],
    };
    for (const s of ORDER_STATUSES) {
      for (const step of nextSteps(s)) expect(allowed[s]).toContain(step.to);
    }
    expect(nextSteps('sent')).toEqual([]);
    expect(nextSteps('nonsense')).toEqual([]);
  });

  it('lists what is in a cart', () => {
    expect(itemLines([{ kind: 'gift', name: 'First year gift box for Maya', qty: 2 }, { kind: 'print', qty: 1 }])).toEqual([
      '2 × First year gift box for Maya',
      'Printed album',
    ]);
    expect(itemLines(null)).toEqual([]);
  });

  it('writes the parcel address', () => {
    expect(parcelAddress({ ship_to: 'Asha', address: '12 Lake Road', city: 'Jaipur', state: 'Rajasthan', pin: '302001' })).toBe('Asha\n12 Lake Road\nJaipur, Rajasthan 302001');
  });
});
