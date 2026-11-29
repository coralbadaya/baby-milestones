import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import Icon from '../Icon';
import ChildAvatar from './ChildAvatar';
import ChildSheet from './ChildSheet';
import { useAuth } from '../../context/AuthContext';
import { useBabyIdentity } from '../../hooks/useBabyIdentity';
import { useMaxWidth } from '../../hooks/useMaxWidth';
import { interact } from '../../utils/haptics';
import { ROUTES } from '../../routes';
import { childAgeShort, childDisplayName, relationInfo } from '../../utils/children';

function childMeta(child) {
  const parts = [];
  const age = childAgeShort(child.birthDate);
  parts.push(age || 'No birthday yet');
  if (child.relation !== 'mine') parts.push(relationInfo(child.relation).short);
  return parts.join(' · ');
}

/**
 * Shows which child the app is working on, and switches between children.
 * Lives in the site header and the baby book's top bar.
 *
 * @param {{ variant?: 'header' | 'book', className?: string, fallback?: import('react').ReactNode }} props
 */
function ChildSwitcher({ variant = 'header', className = '', fallback = null }) {
  const { user, loading: authLoading } = useAuth();
  const { children, activeChild, selectChild, loading } = useBabyIdentity();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(null); // null | 'add' | child
  const wrapRef = useRef(null);
  const menuRef = useRef(null);
  const buttonRef = useRef(null);
  // Phone: the menu is a bottom sheet on the page (the header's blur would trap it).
  const isPhone = useMaxWidth(639);
  const menuId = useId();

  const signedIn = Boolean(user?.id);
  const list = signedIn ? children : (activeChild ? [activeChild] : []);
  const activeIndex = Math.max(0, list.findIndex((c) => c.id === activeChild?.id));

  const close = useCallback((refocus = false) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  }, []);

  // A new page closes the menu.
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    if (open) setOpen(false);
  }

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') close(true);
    };
    const onPointer = (event) => {
      if (wrapRef.current?.contains(event.target) || menuRef.current?.contains(event.target)) return;
      close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    // Put focus on the child being worked on, so arrow keys start there.
    menuRef.current?.querySelector('.kid-menu__child.is-on')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open, close]);

  // Nothing to show before auth settles, or for a first-time visitor with no baby yet.
  if (authLoading || (signedIn && loading && !activeChild)) {
    return <span className={`kid-switch kid-switch--${variant} kid-switch--placeholder ${className}`} aria-hidden="true" />;
  }
  if (!activeChild || (!signedIn && !activeChild.name && !activeChild.birthDate)) return fallback;

  const activeName = childDisplayName(activeChild, activeIndex);

  const onMenuKeyDown = (event) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const items = [...menuRef.current.querySelectorAll('[data-menu-item]')];
    const at = items.indexOf(document.activeElement);
    let next = at;
    if (event.key === 'ArrowDown') next = (at + 1) % items.length;
    if (event.key === 'ArrowUp') next = (at - 1 + items.length) % items.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = items.length - 1;
    event.preventDefault();
    items[next]?.focus();
  };

  const pick = (id) => {
    interact('tap', 'selection');
    selectChild(id);
    close(true);
  };

  const openSheet = (value) => {
    interact('tap', 'light');
    close();
    setSheet(value);
  };

  const menu = (
        <>
          <button
            type="button"
            className={`kid-menu__backdrop${isPhone ? ' kid-menu__backdrop--sheet' : ''}`}
            aria-label="Close"
            tabIndex={-1}
            onClick={() => close(true)}
          />
          <div ref={menuRef} id={menuId} className={`kid-menu${isPhone ? ' kid-menu--sheet' : ''}`} role="group" aria-label="Children" onKeyDown={onMenuKeyDown}>
            <span className="kid-menu__grabber" aria-hidden="true" />
            <p className="kid-menu__title">{list.length > 1 ? 'Switch child' : 'Working on'}</p>
            <ul className="kid-menu__list">
              {list.map((child, index) => {
                const on = child.id === activeChild.id;
                return (
                  <li key={child.id}>
                    <button
                      type="button"
                      data-menu-item
                      className={`kid-menu__child kid-accent--${child.accent}${on ? ' is-on' : ''}`}
                      aria-current={on ? 'true' : undefined}
                      onClick={() => (on ? close(true) : pick(child.id))}
                    >
                      <ChildAvatar name={child.name} accent={child.accent} />
                      <span className="kid-menu__copy">
                        <span className="kid-menu__name">{childDisplayName(child, index)}</span>
                        <span className="kid-menu__meta">{childMeta(child)}</span>
                      </span>
                      {on && <Icon name="check" size={18} className="kid-menu__tick" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="kid-menu__foot">
              <button type="button" data-menu-item className="kid-menu__action" onClick={() => openSheet('add')}>
                <span className="kid-menu__action-icon" aria-hidden="true"><Icon name="plus" size={16} /></span>
                Add a child
                <span className="kid-menu__action-note">or a gift</span>
              </button>
              {signedIn ? (
                <button
                  type="button"
                  data-menu-item
                  className="kid-menu__action"
                  onClick={() => { close(); navigate(`${ROUTES.account}#children`); }}
                >
                  <span className="kid-menu__action-icon" aria-hidden="true"><Icon name="pencil" size={16} /></span>
                  Manage children
                </button>
              ) : (
                <button type="button" data-menu-item className="kid-menu__action" onClick={() => openSheet(activeChild)}>
                  <span className="kid-menu__action-icon" aria-hidden="true"><Icon name="pencil" size={16} /></span>
                  Edit {activeName}
                </button>
              )}
            </div>
          </div>
        </>
  );

  return (
    <div className={`kid-switch kid-switch--${variant} ${className}`} ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`kid-switch__btn${open ? ' is-open' : ''}`}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Working on ${activeName}. Switch or add a child`}
        onClick={() => { interact('tap', 'light'); setOpen((was) => !was); }}
      >
        <ChildAvatar name={activeChild.name} accent={activeChild.accent} size="sm" />
        <span className="kid-switch__text">
          <span className="kid-switch__name">{activeName}</span>
          {variant === 'book' && <span className="kid-switch__meta">{childMeta(activeChild)}</span>}
        </span>
        {list.length > 1 && <span className="kid-switch__count" aria-hidden="true">{list.length}</span>}
        <Icon name="caret-down" size={14} className="kid-switch__caret" />
      </button>

      {open && (isPhone ? createPortal(menu, document.body) : menu)}

      {sheet && (
        <ChildSheet
          child={sheet === 'add' ? null : sheet}
          signedIn={signedIn}
          onClose={() => { setSheet(null); buttonRef.current?.focus(); }}
        />
      )}
    </div>
  );
}

export default ChildSwitcher;
