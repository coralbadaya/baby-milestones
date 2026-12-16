import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { trackEvent } from '../utils/analytics';
import { interact } from '../utils/haptics';
import { prefersReducedMotion, startRouteTransition } from '../utils/viewTransition';
import {
  duckJourneyMusic,
  isJourneyMusicPlaying,
  setJourneyMuted,
  startJourneyMusic,
  stopJourneyMusic,
} from '../utils/journeyMusic';
import { JOURNEY_STOPS, LAST_STOP, stopFromLocation } from './stops';
import { journeyKey, keyPlace, sheetIsOpen } from './keys';
import { readJourney, readMuted, writeJourney, writeMuted } from './journeyStore';
import { JourneyContext } from './useJourney';

/** How long the ball on Today takes to roll away before the Album opens. */
const ROLL_MS = 480;

/**
 * The Album journey's state, for the whole app: where the visitor is on it,
 * the moves (start, next, back, leave), the arrow keys, and the music.
 * The overlay that shows it is `components/journey/JourneyLayer.jsx`.
 */
export function JourneyProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [saved, setSaved] = useState(() => readJourney());
  // The last stop stays on screen after the journey is marked done, until closed.
  const [finale, setFinale] = useState(false);
  const [muted, setMuted] = useState(() => readMuted());
  const [musicOn, setMusicOn] = useState(false);

  const save = useCallback((next) => {
    setSaved(next);
    writeJourney(next);
  }, []);

  const walking = saved.status === 'on' || finale;
  const at = walking ? stopFromLocation(location.pathname, location.search, saved.stop) : null;

  // The browser's Back and Forward move along the thread too: the stop shown
  // comes from the address, and is what a reload comes back to.
  const here = at ?? saved.stop;
  useEffect(() => {
    if (saved.status === 'on' && at != null && at > 0) writeJourney({ status: 'on', stop: at });
  }, [at, saved.status]);

  const go = useCallback((index, { roll = false } = {}) => {
    const stop = JOURNEY_STOPS[index];
    if (!stop) return;
    if (index === LAST_STOP) {
      // Home again: the journey is done, but this last stop stays until closed.
      save({ status: 'done', stop: index });
      setFinale(true);
      trackEvent('journey_done');
    } else {
      save({ status: 'on', stop: index });
      setFinale(false);
    }
    trackEvent('journey_stop', { tab: stop.id });
    interact('navigate', 'light');
    const move = () => startRouteTransition(() => navigate(stop.path, { state: { journey: index } }));
    if (roll && !prefersReducedMotion()) {
      document.documentElement.dataset.journey = 'rolling';
      setTimeout(() => {
        delete document.documentElement.dataset.journey;
        move();
      }, ROLL_MS);
    } else {
      move();
    }
  }, [navigate, save]);

  const playMusic = useCallback(() => {
    if (muted) return;
    startJourneyMusic();
    setMusicOn(true);
  }, [muted]);

  const start = useCallback(() => {
    trackEvent('journey_start');
    playMusic();
    go(1, { roll: true });
  }, [go, playMusic]);

  const close = useCallback(() => {
    stopJourneyMusic();
    duckJourneyMusic(false);
    setMusicOn(false);
    setFinale(false);
  }, []);

  const leave = useCallback(() => {
    if (finale) {
      close();
      return;
    }
    trackEvent('journey_leave', { tab: JOURNEY_STOPS[here]?.id });
    save({ status: 'left', stop: here });
    close();
  }, [close, finale, save, here]);

  const next = useCallback(() => {
    if (finale) {
      close();
      return;
    }
    if (at == null) {
      // Wandered off: Next takes them back to where they were.
      go(here || 1);
      return;
    }
    go(Math.min(LAST_STOP, at + 1));
  }, [at, close, finale, go, here]);

  const back = useCallback(() => {
    if (here > 1) go(here - 1);
  }, [go, here]);

  // The button does what it shows: music on turns it off, off turns it on.
  const shownOn = musicOn && !muted;
  const toggleMute = useCallback(() => {
    const nextMuted = shownOn;
    if (!nextMuted && !isJourneyMusicPlaying()) {
      // A reload mid-journey, or a browser that would not play it, has no
      // music until it is asked for: this tap asks.
      startJourneyMusic();
    }
    setMuted(nextMuted);
    writeMuted(nextMuted);
    setJourneyMuted(nextMuted);
    setMusicOn(!nextMuted);
  }, [shownOn]);

  // The arrow keys, while the journey is on.
  const keys = useRef({ next, back, leave });
  useEffect(() => {
    keys.current = { next, back, leave };
  });
  useEffect(() => {
    if (!walking) return undefined;
    const onKey = (event) => {
      const action = journeyKey(event, { ...keyPlace(event.target), sheetOpen: sheetIsOpen() });
      if (!action) return;
      event.preventDefault();
      keys.current[action]();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [walking]);

  // Leaving the site's pages for the staff portal ends the music.
  useEffect(() => {
    if (!walking) stopJourneyMusic();
  }, [walking]);

  const value = useMemo(() => ({
    status: saved.status,
    stop: here,
    walking,
    finale,
    at,
    stopId: at != null ? JOURNEY_STOPS[at].id : null,
    musicOn: shownOn,
    start,
    next,
    back,
    leave,
    toggleMute,
  }), [saved.status, here, walking, finale, at, shownOn, start, next, back, leave, toggleMute]);

  return <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>;
}
