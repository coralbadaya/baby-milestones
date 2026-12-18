import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { interact } from '../utils/haptics';
import Icon from './Icon';
import { YARN_TRAILS_SITES } from '../constants/sites.js';

/**
 * The Yarn Trails sites, one tap from the logo: yarntrails.com, the Album and
 * the gift shop. The same menu, with the same words, sits beside the logo on
 * book.yarntrails.com and gifts.yarntrails.com (SiteSwitcher in the studio repo).
 */
export default function SiteSwitcher({ current = 'yarntrails' }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const wrapRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') close();
    };
    const onDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open, close]);

  return (
    <div className="site-switch" ref={wrapRef}>
      <button
        type="button"
        className={`site-switch__btn${open ? ' site-switch__btn--open' : ''}`}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="true"
        aria-label="Yarn Trails sites: Yarn Trails, Album, Gifts"
        title="Yarn Trails sites"
        onClick={() => {
          interact('tap', 'selection');
          setOpen((was) => !was);
        }}
      >
        <Icon name="caret-down" size={14} weight="bold" />
      </button>
      {open ? (
        <nav id={menuId} className="site-switch__menu" aria-label="Yarn Trails sites">
          <p className="site-switch__head">Yarn Trails</p>
          {YARN_TRAILS_SITES.map((site) => {
            const here = site.key === current;
            return (
              <a
                key={site.key}
                href={site.url}
                className={`site-switch__item site-switch__item--${site.key}${here ? ' active' : ''}`}
                aria-current={here ? 'page' : undefined}
                onClick={(event) => {
                  interact('tap', 'selection');
                  if (here) {
                    event.preventDefault();
                    close();
                  }
                }}
              >
                <span className="site-switch__icon" aria-hidden="true">
                  <Icon name={site.icon} size={20} />
                </span>
                <span className="site-switch__text">
                  <span className="site-switch__name">{site.name}</span>
                  <span className="site-switch__line">{site.line}</span>
                </span>
                {here ? (
                  <span className="site-switch__here">
                    <Icon name="check" size={16} weight="bold" />
                    <span className="sr-only">You are here</span>
                  </span>
                ) : null}
              </a>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}
