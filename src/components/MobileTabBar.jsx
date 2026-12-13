import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import Icon from './Icon';
import { useAuth } from '../context/AuthContext';
import { accountHolderName } from './HeaderMobileActions';
import { interact } from '../utils/haptics';
import { MOBILE_TABS, MORE_MENU, PREMIUM_NAV, ROUTES, mobileTabFromPath } from '../routes';

/** The More sheet: every page that isn't one of the four tabs, plus account and Plus. */
function MoreSheet({ onClose, pathname }) {
  const { user, profile } = useAuth();
  const holder = user ? accountHolderName(profile, user) : '';
  const sheetRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    sheetRef.current?.querySelector('a')?.focus();
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const isHere = (to) => pathname === to || (to !== ROUTES.home && pathname.startsWith(`${to}/`));

  return createPortal(
    <div className="more-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <nav ref={sheetRef} className="more-sheet" aria-labelledby={titleId}>
        <span className="more-sheet__grabber" aria-hidden="true" />
        <div className="more-sheet__head">
          <h2 id={titleId} className="more-sheet__title">More</h2>
          <button type="button" className="more-sheet__close" onClick={onClose} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>
        {MORE_MENU.map((group) => (
          <section key={group.heading} className="more-sheet__group" aria-label={group.heading}>
            <p className="more-sheet__heading">{group.heading}</p>
            <ul className="more-sheet__list">
              {group.links.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className={`more-sheet__link${isHere(link.to) ? ' is-here' : ''}`}
                    aria-current={isHere(link.to) ? 'page' : undefined}
                    onClick={() => { interact('tap', 'selection'); onClose(); }}
                  >
                    <span className="more-sheet__icon" aria-hidden="true"><Icon name={link.icon} size={20} /></span>
                    <span className="more-sheet__copy">
                      <span className="more-sheet__label">{link.label}</span>
                      {link.meta && <span className="more-sheet__meta">{link.meta}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <div className="more-sheet__foot">
          <Link
            to={user ? ROUTES.account : ROUTES.login}
            className="more-sheet__account"
            onClick={() => { interact('tap', 'selection'); onClose(); }}
          >
            <Icon name="user" size={18} />
            <span className="more-sheet__account-name">{user ? holder : 'Sign in'}</span>
          </Link>
          <Link
            to={PREMIUM_NAV.to}
            className="more-sheet__plus"
            onClick={() => { interact('tap', 'selection'); onClose(); }}
          >
            <Icon name="sparkles" size={18} />
            {PREMIUM_NAV.label}
          </Link>
        </div>
      </nav>
    </div>,
    document.body,
  );
}

/**
 * Phone bottom bar: Today · Baby · Essentials · Book · More. Each route lights
 * exactly one tab. Hidden from 769px, where the header carries the navigation.
 */
function MobileTabBar() {
  const { pathname } = useLocation();
  const [pendingTab, setPendingTab] = useState(null);
  // A tapped tab lights at once, before its page has finished loading.
  const current = pendingTab || mobileTabFromPath(pathname);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);

  // A new page closes the sheet.
  const [sheetPath, setSheetPath] = useState(pathname);
  if (sheetPath !== pathname) {
    setSheetPath(pathname);
    if (moreOpen) setMoreOpen(false);
    if (pendingTab) setPendingTab(null);
  }

  const closeMore = () => {
    setMoreOpen(false);
    moreRef.current?.focus();
  };

  return (
    <>
      <nav className="mobile-nav" aria-label="Primary">
        {MOBILE_TABS.map((tab) => {
          const on = current === tab.key;
          const inner = (
            <>
              <Icon name={tab.icon} size={24} weight={on ? 'fill' : 'regular'} />
              <span>{tab.label}</span>
            </>
          );
          if (!tab.to) {
            return (
              <button
                key={tab.key}
                ref={moreRef}
                type="button"
                className={on || moreOpen ? 'active' : ''}
                aria-label={tab.label}
                aria-haspopup="dialog"
                aria-expanded={moreOpen}
                onClick={() => { interact('tap', 'selection'); setMoreOpen(true); }}
              >
                {inner}
              </button>
            );
          }
          return (
            <Link
              key={tab.key}
              to={tab.to}
              className={on ? 'active' : ''}
              aria-label={tab.label}
              aria-current={on ? 'page' : undefined}
              onClick={() => {
                interact('tap', 'selection');
                if (mobileTabFromPath(pathname) !== tab.key) setPendingTab(tab.key);
              }}
            >
              {inner}
            </Link>
          );
        })}
      </nav>
      {moreOpen && <MoreSheet onClose={closeMore} pathname={pathname} />}
    </>
  );
}

export default MobileTabBar;
