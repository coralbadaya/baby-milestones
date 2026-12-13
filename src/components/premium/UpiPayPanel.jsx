import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { SKU_LABELS } from '../../constants/premium';
import { UPI_ID } from '../../utils/upiCheckout';
import { formatPremiumAmount } from '../../utils/premiumPricing';

function UpiPayPanel({ claim, busy, notice, whatsappHref, onPaid, onCopy }) {
  const [src, setSrc] = useState('');

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(claim.link, { margin: 1, width: 440, errorCorrectionLevel: 'M' })
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch(() => {
        if (!cancelled) setSrc('');
      });
    return () => {
      cancelled = true;
    };
  }, [claim.link]);

  const waiting = claim.status === 'pending';
  const amount = formatPremiumAmount(claim.amountInr, 'INR');

  return (
    <div className="upi-pay">
      <p className="upi-pay__plan">{SKU_LABELS[claim.sku] || 'Plus'}</p>
      <p className="upi-pay__amount">{amount}</p>
      {src ? (
        <img className="upi-pay__qr" src={src} width="220" height="220" alt="UPI payment QR" />
      ) : (
        <p className="upi-pay__fallback">Scan is unavailable. Pay the UPI id below with the note.</p>
      )}
      <p className="upi-pay__row">
        <span className="upi-pay__label">UPI id</span>
        <button type="button" className="upi-pay__copy" onClick={() => onCopy(UPI_ID)}>
          {UPI_ID}
        </button>
      </p>
      <p className="upi-pay__row">
        <span className="upi-pay__label">Note</span>
        <button type="button" className="upi-pay__copy" onClick={() => onCopy(claim.note)}>
          {claim.note}
        </button>
      </p>
      <p className="upi-pay__when">
        Plus starts after the payment is confirmed, usually the same day.
      </p>
      {waiting ? (
        <>
          <p className="upi-pay__waiting" role="status">Waiting for approval.</p>
          {whatsappHref ? (
            <a className="upi-pay__whatsapp" href={whatsappHref} target="_blank" rel="noreferrer">
              Send the note on WhatsApp
            </a>
          ) : null}
        </>
      ) : (
        <button type="button" className="btn-primary upi-pay__paid" disabled={busy} onClick={onPaid}>
          I have paid
        </button>
      )}
      {notice ? <p className="upi-pay__notice" role="status">{notice}</p> : null}
    </div>
  );
}

export default UpiPayPanel;
