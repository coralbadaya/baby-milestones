import { describe, expect, it } from 'vitest';
import {
  UPI_ID,
  UPI_WHATSAPP,
  upiClaimMessage,
  upiPayLink,
  upiWhatsappUrl,
  viewUpiClaim,
} from './upiCheckout';

describe('upiPayLink', () => {
  it('builds an INR link for ₹399 with the payee and the note', () => {
    const link = upiPayLink({ amountInr: 399, note: 'YT-A1B2C3' });
    expect(link).toBe(
      'upi://pay?pa=9509340191%40ptaxis&pn=Yarn%20Trails&am=399&cu=INR&tn=YT-A1B2C3',
    );
    expect(link).toContain(encodeURIComponent(UPI_ID));
  });

  it('builds an INR link for ₹2,499', () => {
    const link = upiPayLink({ amountInr: 2499, note: 'YT-YEAR01' });
    expect(link).toContain('am=2499');
    expect(link).toContain('cu=INR');
    expect(link).toContain('tn=YT-YEAR01');
  });
});

describe('viewUpiClaim', () => {
  it('keeps the server amount', () => {
    const view = viewUpiClaim({
      id: 'claim-1',
      sku: 'plus_monthly',
      amount_inr: 399,
      amount: 1,
      note: 'YT-A1B2C3',
      status: 'open',
    });
    expect(view.amountInr).toBe(399);
    expect(view.link).toContain('am=399');
    expect(view.link).not.toContain('am=1');
  });
});

describe('upi claim notice', () => {
  it('puts the amount and the note in the mail and WhatsApp text', () => {
    const message = upiClaimMessage({
      amountInr: 2499,
      note: 'YT-YEAR01',
      sku: 'plus_annual',
      email: 'parent@example.com',
    });
    expect(message).toContain('₹2499');
    expect(message).toContain('YT-YEAR01');
    expect(message).toContain('parent@example.com');
    const url = upiWhatsappUrl(message);
    expect(url.startsWith(`https://wa.me/${UPI_WHATSAPP}?text=`)).toBe(true);
    expect(decodeURIComponent(url)).toContain('YT-YEAR01');
  });
});
