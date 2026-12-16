import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { JOURNEY_STOPS, JOURNEY_LENGTH, LAST_STOP, stopCount } from '../../journey/stops';
import { sheetIsOpen } from '../../journey/keys';
import { useJourney } from '../../journey/useJourney';
import Icon from '../Icon';
import YarnBall from '../yarn/YarnBall';
import JourneyThread from './JourneyThread';
import '../../styles/journey.css';

/**
 * The size of the ball in the bar: it unwinds a little at each stop on the
 * way out, and is whole again at home.
 */
function ballScale(index) {
  if (index == null || index >= LAST_STOP) return 1;
  return 1 - (index - 1) * (0.42 / (JOURNEY_LENGTH - 1));
}

/** Watch for a sheet opening over the page, so the bar can step out of its way. */
function useSheetOpen() {
  const [open, setOpen] = useState(() => sheetIsOpen());
  useEffect(() => {
    const check = () => setOpen(sheetIsOpen());
    const watcher = new MutationObserver(check);
    watcher.observe(document.body, { childList: true });
    check();
    return () => watcher.disconnect();
  }, []);
  return open;
}

/**
 * What the visitor sees while walking the Album journey: the thread leading
 * to the part of the page the stop is about, and a bar with the stop's words,
 * Back, Next, the music, and a way to leave. While a sheet is open (the story
 * reader at the Stories stop) the bar shrinks to a pill at the top, out of the
 * sheet's way.
 */
function JourneyLayer() {
  const journey = useJourney();
  const ballRef = useRef(null);
  const sheetOpen = useSheetOpen();
  const at = journey?.at;
  const stop = at != null ? JOURNEY_STOPS[at] : null;
  const remembered = JOURNEY_STOPS[journey?.stop] || JOURNEY_STOPS[1];
  const home = at === LAST_STOP;

  // Once the visitor scrolls the page themselves they are reading it: the dim
  // lifts and the bar shrinks to one row, until the next stop.
  const [readingAt, setReadingAt] = useState(null);
  const reading = at != null && readingAt === at;
  const walking = Boolean(journey?.walking);
  useEffect(() => {
    if (!walking || at == null) return undefined;
    const onMove = (event) => {
      if (event.target?.closest?.('.journey-bar, [role="dialog"]')) return;
      setReadingAt(at);
    };
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('wheel', onMove, { passive: true });
    return () => {
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('wheel', onMove);
    };
  }, [walking, at]);

  // Home again: the ball at the foot of Today winds the thread back in.
  useEffect(() => {
    if (!home) return undefined;
    document.documentElement.dataset.journey = 'home';
    return () => { delete document.documentElement.dataset.journey; };
  }, [home]);

  if (!journey?.walking) return null;

  const lost = !stop;
  const index = lost ? journey.stop : at;
  const last = index >= LAST_STOP;
  const nextLabel = lost ? 'Back to the thread' : last ? 'Done' : 'Next';

  // Drawn at the top of the page, like the sheets, so it can sit over them.
  return createPortal(
    <>
      {!lost && <JourneyThread key={at} selectors={stop.target} fromRef={ballRef} stopKey={at} reading={reading} />}

      <section
        className={`journey-bar${sheetOpen ? ' journey-bar--top' : ''}${last ? ' journey-bar--home' : ''}${reading && !sheetOpen ? ' journey-bar--reading' : ''}`}
        aria-label="Album journey"
      >
        <span ref={ballRef} className="journey-bar__ball" style={{ '--ball-scale': ballScale(index) }}>
          <YarnBall tone="coral" fibre={false} shadow={false} />
        </span>

        <div className="journey-bar__copy" aria-live="polite">
          <p className="journey-bar__count">
            {lost ? `Stopped at ${remembered.label}` : `${stopCount(index)} · ${stop.label}`}
          </p>
          {!sheetOpen && (
            <>
              <h2 className="journey-bar__title">{lost ? 'You stepped off the thread' : stop.title}</h2>
              {!lost && stop.text && <p className="journey-bar__text">{stop.text}</p>}
            </>
          )}
        </div>

        <div className="journey-bar__actions">
          {!sheetOpen && !last && (
            <button
              type="button"
              className="journey-bar__btn"
              onClick={journey.back}
              disabled={index <= 1}
              aria-label="Back one stop"
              title="Back (←)"
            >
              <Icon name="caret-left" size={18} weight="bold" />
            </button>
          )}
          <button
            type="button"
            className="journey-bar__btn journey-bar__btn--next"
            onClick={journey.next}
            title={last ? 'Close' : 'Next (→)'}
          >
            <span>{nextLabel}</span>
            {!last && <Icon name="caret-right" size={18} weight="bold" />}
          </button>
          {!sheetOpen && (
            <button
              type="button"
              className={`journey-bar__btn journey-bar__btn--music${journey.musicOn ? ' is-on' : ''}`}
              onClick={journey.toggleMute}
              aria-pressed={journey.musicOn}
              aria-label={journey.musicOn ? 'Turn the music off' : 'Turn the music on'}
              title={journey.musicOn ? 'Music off' : 'Music on'}
            >
              <Icon name={journey.musicOn ? 'speaker-high' : 'speaker-slash'} size={18} />
            </button>
          )}
          {!last && (
            <button
              type="button"
              className="journey-bar__btn journey-bar__btn--leave"
              onClick={journey.leave}
              aria-label="Leave the journey"
              title="Leave (Esc)"
            >
              <Icon name="close" size={16} weight="bold" />
            </button>
          )}
        </div>
      </section>
    </>,
    document.body,
  );
}

export default JourneyLayer;
