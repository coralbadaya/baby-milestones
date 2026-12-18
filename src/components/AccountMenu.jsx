import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { interact } from '../utils/haptics';
import { MOBILE_USER_MENU, ROUTES } from '../routes';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

/**
 * Sign out from the account menu. One tap: everything is saved to the account,
 * and signing out reloads the site on Today.
 */
export function SignOutItem() {
  const { signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const onClick = async () => {
    interact('tap', 'light');
    setBusy(true);
    setFailed(false);
    try {
      await signOut();
    } catch {
      setBusy(false);
      setFailed(true);
    }
  };

  return (
    <>
      <button
        type="button"
        className="header-user-menu__signout"
        onClick={onClick}
        disabled={busy}
      >
        <Icon name="sign-out" size={20} />
        {busy ? 'Signing out…' : 'Sign out'}
      </button>
      {failed ? (
        <p className="header-user-menu__error" role="alert">Could not sign out. Check your connection and try again.</p>
      ) : null}
    </>
  );
}

/** The menu body for a signed-in parent: who is signed in, the links, and Sign out. */
export function MemberMenuBody({ name, email, pathname, onNav }) {
  return (
    <>
      <div className="header-user-menu__who">
        <span className="header-user-menu__name">{name}</span>
        {email && email !== name ? <span className="header-user-menu__email">{email}</span> : null}
      </div>
      {MOBILE_USER_MENU.member.map((item) => (
        <Link
          key={item.key}
          to={item.to}
          className={pathname === item.to ? 'active' : ''}
          onClick={onNav}
        >
          {item.label}
        </Link>
      ))}
      <div className="header-user-menu__rule" aria-hidden />
      <SignOutItem />
    </>
  );
}

/** Wide screens: the parent's name in the header opens this menu. */
export default function AccountMenu({ name }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  // The page the menu was opened on: following a link to another page closes it.
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === pathname;
  const menuId = useId();
  const wrapRef = useRef(null);

  const close = useCallback(() => setOpenOn(null), []);
  const onNav = useCallback(() => {
    interact('tap', 'selection');
    close();
  }, [close]);

  useEffect(() => {
    if (!open) return undefined;
    function onKey(event) {
      if (event.key === 'Escape') close();
    }
    function onPointerDown(event) {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) close();
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open, close]);

  return (
    <div className="header-account" ref={wrapRef}>
      <button
        type="button"
        className={`header-auth header-account__trigger${pathname === ROUTES.account || open ? ' active' : ''}`}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="true"
        title={name}
        onClick={() => {
          interact('tap', 'selection');
          setOpenOn(open ? null : pathname);
        }}
      >
        <span className="header-auth-name">{name}</span>
        <Icon name="caret-down" size={14} weight="bold" />
      </button>
      {open ? (
        <nav id={menuId} className="header-user-menu header-account__menu" aria-label="Account">
          <MemberMenuBody name={name} email={user?.email} pathname={pathname} onNav={onNav} />
        </nav>
      ) : null}
    </div>
  );
}
