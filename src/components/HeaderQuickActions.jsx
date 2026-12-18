import { useCallback, useId, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { interact } from '../utils/haptics';
import Icon from './Icon';
import Sheet from './Sheet';
import { useAuth } from '../context/AuthContext';
import { useSharedCartCount } from '../utils/sharedCart';
import { CART_URL, presetsFor, whatsappLink } from '../utils/whatsappMessage';


function WhatsAppSheet({ name, onClose }) {
  const titleId = useId();
  const fieldId = useId();
  const { pathname } = useLocation();
  // Opened on an Album page, the Album question comes first; elsewhere the order one.
  const [presets] = useState(() => presetsFor(pathname));
  const [preset, setPreset] = useState(presets[0].key);
  const [message, setMessage] = useState(() => presets[0].text(name));

  const choose = (item) => {
    interact('tap', 'selection');
    setPreset(item.key);
    setMessage(item.text(name));
  };

  return (
    <Sheet titleId={titleId} onClose={onClose} className="wa-sheet">
      <header className="kid-sheet__head">
        <div className="kid-sheet__heading">
          <h2 id={titleId} className="kid-sheet__title">Message us on WhatsApp</h2>
          <span className="kid-sheet__hint">Pick a message, change it as you like, then send it from WhatsApp.</span>
        </div>
        <button type="button" className="kid-sheet__close sheet__close" onClick={onClose} aria-label="Close">
          <Icon name="close" size={18} weight="bold" />
        </button>
      </header>

      <div className="wa-sheet__presets" role="radiogroup" aria-label="Ready-made messages">
        {presets.map((item) => (
          <button
            key={item.key}
            type="button"
            role="radio"
            aria-checked={preset === item.key}
            className={`wa-sheet__preset${preset === item.key ? ' active' : ''}`}
            onClick={() => choose(item)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <label className="wa-sheet__label" htmlFor={fieldId}>Your message</label>
      <textarea
        id={fieldId}
        className="wa-sheet__field"
        rows={4}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        data-autofocus
      />

      <div className="kid-sheet__actions">
        <a
          className="btn-primary kid-sheet__primary wa-sheet__send"
          href={whatsappLink(message)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            interact('tap', 'light');
            onClose();
          }}
        >
          <Icon name="whatsapp" size={20} />
          Open in WhatsApp
        </a>
      </div>
    </Sheet>
  );
}

/**
 * WhatsApp and Cart, in the header of every page, for visitors and parents,
 * on a phone and on a wide screen. book.yarntrails.com and gifts.yarntrails.com
 * have the same pair in the same place. The cart is the one the gift shop keeps:
 * its count shows here, and Cart opens it there.
 */
export default function HeaderQuickActions({ name = '', className = '' }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { user } = useAuth();
  const count = useSharedCartCount(user?.id || '');
  const cartLabel = count ? `Cart, ${count} ${count === 1 ? 'thing' : 'things'}` : 'Cart, empty';

  return (
    <div className={`header-quick ${className}`.trim()}>
      <button
        type="button"
        className="header-quick__btn header-quick__btn--wa"
        aria-label="Message Yarn Trails on WhatsApp"
        title="WhatsApp"
        onClick={() => {
          interact('tap', 'selection');
          setOpen(true);
        }}
      >
        <Icon name="whatsapp" size={22} />
      </button>
      <a
        className="header-quick__btn header-quick__btn--cart"
        href={CART_URL}
        aria-label={cartLabel}
        title={cartLabel}
        data-cart-count={count || undefined}
        onClick={() => interact('tap', 'selection')}
      >
        <Icon name="shopping-cart" size={22} />
        {count > 0 ? (
          <span key={count} className="header-quick__badge" aria-hidden="true">
            {count > 9 ? '9+' : count}
          </span>
        ) : null}
      </a>
      {open ? <WhatsAppSheet name={name} onClose={close} /> : null}
    </div>
  );
}
