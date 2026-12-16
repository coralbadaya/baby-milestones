import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { interact } from '../utils/haptics';
import { PRIMARY_NAV, PREMIUM_NAV, ROUTES, navSectionFromPath } from '../routes';
import { useAuth } from '../context/AuthContext';
import CoralLogo from './CoralLogo';
import HeaderMobileActions, { accountHolderName } from './HeaderMobileActions';
import HeaderQuickActions from './HeaderQuickActions';
import ChildSwitcher from './children/ChildSwitcher';
import MobileTabBar from './MobileTabBar';

function pagePath(to) {
  return String(to).split('#')[0];
}

function isNamedPage(pathname, to) {
  const path = pagePath(to);
  if (path === ROUTES.home) return pathname === ROUTES.home;
  if (path === ROUTES.baby) return pathname === ROUTES.baby;
  if (path === ROUTES.communityTab('feed')) {
    return pathname === path || pathname.startsWith(`${path}/`);
  }
  return pathname === path || pathname.startsWith(`${path}/`);
}

function Header() {
  const { pathname } = useLocation();
  const section = navSectionFromPath(pathname);
  const { user, profile, loading } = useAuth();
  const holder = user ? accountHolderName(profile, user) : '';

  // The section whose menu was just used. Its menu stays shut until the pointer or focus comes back.
  const [dismissedMenu, setDismissedMenu] = useState(null);

  const navClass = (key) => (section === key ? 'active' : '');
  const onNav = () => interact('tap', 'selection');

  /**
   * A menu opens on hover or focus. Following a link does not reload the page,
   * so the link would keep focus and hold its menu open over the new page.
   */
  const onMenuNav = (key) => (event) => {
    onNav();
    event.currentTarget.blur();
    setDismissedMenu(key);
  };
  const reopenMenus = () => setDismissedMenu(null);

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <Link to={PRIMARY_NAV[0].to} className="header-logo" onClick={onNav}>
            <CoralLogo variant="lockup" size={27} tagline={null} />
          </Link>
          <ChildSwitcher variant="header" />
          <nav className="header-nav" aria-label="Primary">
            <div className="header-nav-links">
              {PRIMARY_NAV.map((item) => (
                <div
                  key={item.key}
                  className={`header-item${dismissedMenu === item.key ? ' header-item--dismissed' : ''}`}
                  onPointerEnter={reopenMenus}
                  onPointerLeave={reopenMenus}
                  onFocus={reopenMenus}
                >
                  <Link to={item.to} className={navClass(item.key)} onClick={onMenuNav(item.key)}>
                    {item.label}
                  </Link>
                  {item.pages ? (
                    <div className="header-menu" role="group" aria-label={`${item.label} pages`}>
                      {item.pages.map((page) => (
                        <Link
                          key={page.to}
                          to={page.to}
                          className={isNamedPage(pathname, page.to) ? 'active' : ''}
                          onClick={onMenuNav(item.key)}
                        >
                          {page.label}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="header-nav-foot">
              {!loading && user ? <HeaderQuickActions name={holder} /> : null}
              {!loading && (
                user ? (
                  <Link
                    to={ROUTES.account}
                    className={`header-auth ${pathname === ROUTES.account ? 'active' : ''}`}
                    onClick={onNav}
                    title={holder}
                  >
                    <span className="header-auth-name">{holder}</span>
                  </Link>
                ) : (
                  <Link
                    to={ROUTES.login}
                    className={`header-auth ${pathname === ROUTES.login || pathname === ROUTES.signup ? 'active' : ''}`}
                    onClick={onNav}
                  >
                    Sign in
                  </Link>
                )
              )}
              <Link
                to={PREMIUM_NAV.to}
                className={`header-cta ${navClass(PREMIUM_NAV.key)}`}
                onClick={onNav}
              >
                {PREMIUM_NAV.label}
              </Link>
            </div>
          </nav>
          <HeaderMobileActions />
        </div>
      </header>
      <MobileTabBar />
    </>
  );
}

export default Header;
