import { useEffect, useState } from 'react';
import { trackEvent } from '../../utils/analytics';
import { interact } from '../../utils/haptics';

const DISMISS_KEY = 'yarntrails-install-prompt-dismissed';
const VISITS_KEY = 'yarntrailsVisits';
const SESSION_KEY = 'yarntrailsVisitCounted';
const SHOW_AFTER_MS = 4000;

function isMobile() {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
}

function isIos() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

/** Count one visit per browser session. */
function countVisit() {
  try {
    if (sessionStorage.getItem(SESSION_KEY)) return Number(localStorage.getItem(VISITS_KEY) || 1);
    sessionStorage.setItem(SESSION_KEY, '1');
    const visits = Number(localStorage.getItem(VISITS_KEY) || 0) + 1;
    localStorage.setItem(VISITS_KEY, String(visits));
    return visits;
  } catch {
    return 1;
  }
}

/** Something worth coming back for: a birth date or a ticked milestone. */
function hasMeaningfulAction() {
  try {
    if (localStorage.getItem('babyBirthDate')) return true;
    const checks = JSON.parse(localStorage.getItem('babyMilestoneChecks') || '{}');
    return Object.values(checks).some(Boolean);
  } catch {
    return false;
  }
}

/**
 * "Add to Home Screen": only on a phone, on a second visit, after the parent has
 * done something worth coming back for, a few seconds after the page settles,
 * and never once dismissed. Android gets the browser's own install prompt;
 * iPhone gets the two taps to do it (Safari has no prompt).
 */
function InstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [installEvent, setInstallEvent] = useState(null);

  useEffect(() => {
    const visits = countVisit();
    const onBeforeInstall = (event) => {
      event.preventDefault();
      setInstallEvent(event);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    let timer;
    const eligible = isMobile()
      && visits >= 2
      && hasMeaningfulAction()
      && !localStorage.getItem(DISMISS_KEY)
      && !window.matchMedia('(display-mode: standalone)').matches;
    if (eligible) timer = setTimeout(() => setVisible(true), SHOW_AFTER_MS);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  if (!visible) return null;
  const ios = isIos();
  // Android without the browser's prompt (already installed or unsupported): nothing useful to offer.
  if (!ios && !installEvent) return null;

  const dismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, '1'); } catch { /* private mode */ }
    setVisible(false);
  };

  const install = async () => {
    interact('tap', 'light');
    trackEvent('install_banner_click', { action: 'install' });
    installEvent.prompt();
    await installEvent.userChoice.catch(() => null);
    dismiss();
  };

  return (
    <div className="install-prompt" role="region" aria-label="Add Yarn Trails to your home screen">
      <p>
        <strong>Keep Yarn Trails one tap away</strong>
        {ios
          ? ' — tap Share, then “Add to Home Screen”.'
          : ' — add it to your home screen, like an app.'}
      </p>
      <div className="install-prompt__actions">
        {!ios && (
          <button type="button" className="btn-primary" onClick={install}>
            Add to home screen
          </button>
        )}
        <button type="button" className="btn-ghost" onClick={dismiss}>
          {ios ? 'Got it' : 'Not now'}
        </button>
      </div>
    </div>
  );
}

export default InstallPrompt;
