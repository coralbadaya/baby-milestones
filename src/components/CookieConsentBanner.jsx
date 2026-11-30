import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { useCookieConsent } from '../context/CookieConsentContext';
import { ROUTES } from '../routes';
import { interact } from '../utils/haptics';

const subscribeNothing = () => () => {};

function CookieConsentBanner() {
  const {
    showBanner,
    consent,
    acceptAnalytics,
    rejectAnalytics,
    closePreferences,
  } = useCookieConsent();

  // Not part of the build-time HTML (plan P1-13): crawlers shouldn't read it
  // first, and visitors who already chose shouldn't see it flash.
  const inBrowser = useSyncExternalStore(subscribeNothing, () => true, () => false);

  if (!inBrowser || !showBanner) return null;

  const isUpdating = consent !== null;

  return (
    <div
      className={`cookie-consent${isUpdating ? ' cookie-consent--full' : ''}`}
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-consent-title"
      aria-describedby="cookie-consent-desc"
    >
      <div className="cookie-consent-inner">
        <div className="cookie-consent-copy">
          {isUpdating ? (
            <>
              <p id="cookie-consent-title" className="cookie-consent-title">Cookie preferences</p>
              <p id="cookie-consent-desc" className="cookie-consent-desc">
                Choose whether Yarn Trails may collect first-party usage analytics (and optional
                Google Analytics, when configured) to understand aggregate product use. Essential
                storage for your entries always stays on your device. We do not sell this data.
              </p>
            </>
          ) : (
            // First visit: two short lines, the detail one tap away. A slim bar, not a wall of text.
            <p id="cookie-consent-desc" className="cookie-consent-desc cookie-consent-desc--short">
              <strong id="cookie-consent-title">Your privacy.</strong>
              {' '}Essential storage keeps the app working. May we also count visits to improve
              Yarn Trails? Never sold.
              {' '}
              <Link to={ROUTES.cookies} className="cookie-consent-link">Details</Link>
            </p>
          )}
        </div>
        <div className="cookie-consent-actions">
          <button
            type="button"
            className="cookie-consent-btn cookie-consent-btn--primary"
            onClick={() => {
              interact('tap', 'light');
              acceptAnalytics();
            }}
          >
            {isUpdating ? 'Accept analytics' : 'Allow'}
          </button>
          <button
            type="button"
            className="cookie-consent-btn cookie-consent-btn--ghost"
            onClick={() => {
              interact('tap', 'light');
              rejectAnalytics();
            }}
          >
            {isUpdating ? 'Essential only' : 'No thanks'}
          </button>
          {isUpdating ? (
            <button
              type="button"
              className="cookie-consent-btn cookie-consent-btn--text"
              onClick={() => {
                interact('tap', 'light');
                closePreferences();
              }}
            >
              Close
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default CookieConsentBanner;
