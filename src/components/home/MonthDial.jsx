import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon';
import Reveal from './Reveal';
import { JOURNEY_MONTH_IMAGES, journeyStillSet, journeyStillSmall } from '../../data/journeyMonthImages';
import milestones from '../../data/milestones';
import { useScrollScene } from '../../hooks/useScrollScene';
import { ROUTES } from '../../routes';
import { interact } from '../../utils/haptics';
import { clamp } from '../../utils/scrollScenes';
import { prefersReducedMotion } from '../../utils/viewTransition';

/** Width of one month on the strip. today-motion.css uses the same number. */
const STEP = 56;
const FIRST_SHOWN = 6;
/** The card crops a 4:3 picture to its height, so it is drawn about this wide. */
const CARD_SIZES = '(min-width: 960px) 600px, 540px';
const BIRTHDAYS = { 12: '1st birthday', 24: '2nd birthday', 36: '3rd birthday' };
const KEY_STEPS = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -6, PageUp: 6 };

const LAST = milestones.length;
const monthData = (month) => milestones.find((entry) => entry.month === month) || milestones[0];

/**
 * "Slide through 36 months": a strip of months that drives one large card.
 * A visitor can try the product before giving a birth date.
 *
 * The strip is a slider for the keyboard and a screen reader (arrow keys,
 * Home, End), a swipe on a phone and a drag with a mouse.
 */
function MonthDial() {
  const [month, setMonth] = useState(FIRST_SHOWN);
  // The picture on show, and the one under it while the next fades in.
  const [front, setFront] = useState(FIRST_SHOWN);
  const [under, setUnder] = useState(null);
  const stripRef = useRef(null);
  const itemRefs = useRef([]);
  const frame = useRef(0);
  const drag = useRef(null);
  // Where the strip is heading, so quick key presses add up before it arrives.
  const heading = useRef(null);
  const cardRef = useScrollScene();

  const data = monthData(month);
  const count = data.physical.length + data.emotional.length;

  const go = (target, smooth = true) => {
    const strip = stripRef.current;
    if (!strip) return;
    heading.current = clamp(target, 1, LAST);
    strip.scrollTo({
      left: (heading.current - 1) * STEP,
      behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto',
    });
  };

  // Open on month 6 without a visible scroll.
  useLayoutEffect(() => {
    const strip = stripRef.current;
    if (strip) strip.scrollLeft = (FIRST_SHOWN - 1) * STEP;
  }, []);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return undefined;
    const read = () => {
      frame.current = 0;
      const position = strip.scrollLeft / STEP;
      const near = Math.round(position);
      for (let i = Math.max(0, near - 3); i <= Math.min(LAST - 1, near + 3); i += 1) {
        itemRefs.current[i]?.style.setProperty('--k', Math.max(0, 1 - Math.abs(i - position)).toFixed(3));
      }
      if (near + 1 === heading.current) heading.current = null;
      setMonth(clamp(near + 1, 1, LAST));
    };
    const onScroll = () => {
      if (!frame.current) frame.current = requestAnimationFrame(read);
    };
    strip.addEventListener('scroll', onScroll, { passive: true });
    read();
    return () => {
      strip.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  // Have the neighbours ready, so a slow drag never shows an empty card.
  useEffect(() => {
    [month - 1, month + 1].forEach((near) => {
      const srcset = journeyStillSet(near);
      if (!srcset) return;
      const image = new Image();
      image.sizes = CARD_SIZES;
      image.srcset = srcset;
    });
  }, [month]);

  const onKeyDown = (event) => {
    const step = KEY_STEPS[event.key];
    if (step) {
      event.preventDefault();
      go((heading.current ?? month) + step);
    } else if (event.key === 'Home') {
      event.preventDefault();
      go(1);
    } else if (event.key === 'End') {
      event.preventDefault();
      go(LAST);
    }
  };

  /* A mouse cannot swipe, so let it drag. */
  const onPointerDown = (event) => {
    if (event.pointerType !== 'mouse') return;
    heading.current = null;
    drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event) => {
    const state = drag.current;
    if (!state) return;
    const dx = event.clientX - state.x;
    if (Math.abs(dx) > 4) {
      state.moved = true;
      event.currentTarget.classList.add('is-drag');
    }
    if (state.moved) event.currentTarget.scrollLeft = state.left - dx;
  };
  const onPointerEnd = (event) => {
    const state = drag.current;
    if (!state) return;
    drag.current = null;
    const strip = event.currentTarget;
    strip.classList.remove('is-drag');
    if (state.moved) {
      go(Math.round(strip.scrollLeft / STEP) + 1);
    } else {
      const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-month]');
      if (hit) go(Number(hit.dataset.month));
    }
  };

  const loaded = () => {
    if (front === month) return;
    setUnder(front);
    setFront(month);
  };

  return (
    <section className="td-wrap td-dial" aria-labelledby="td-dial-title">
      <div className="td-dial__intro">
        <Reveal as="p" className="td-dial__eyebrow">Try it</Reveal>
        <Reveal as="h2" id="td-dial-title" className="td-dial__title">Slide through 36 months</Reveal>
        <Reveal as="p" className="td-dial__sub" index={1}>
          Every month has its own page: what often shows up, what to watch for, and play ideas.
        </Reveal>
      </div>

      <Reveal className="td-dial__stage">
        <div ref={cardRef} className="td-dial__card" data-tilt>
          <div className="td-dial__photos">
            {under && under !== front && under !== month && (
              <img key={under} className="td-dial__img is-on" src={journeyStillSmall(under)} srcSet={journeyStillSet(under)} sizes={CARD_SIZES} alt="" width="640" height="480" loading="lazy" />
            )}
            <img
              key={front}
              className="td-dial__img is-on is-front"
              src={journeyStillSmall(front)}
              srcSet={journeyStillSet(front)}
              sizes={CARD_SIZES}
              alt={JOURNEY_MONTH_IMAGES[front]?.alt || ''}
              width="640"
              height="480"
              loading="lazy"
            />
            {month !== front && (
              <img key={month} className="td-dial__img" src={journeyStillSmall(month)} srcSet={journeyStillSet(month)} sizes={CARD_SIZES} alt="" width="640" height="480" loading="lazy" onLoad={loaded} />
            )}
          </div>
          <div className="td-dial__plate">
            <div key={month} className="td-dial__words">
              <div className="td-dial__top">
                <p className="td-dial__heading">
                  <span className="td-dial__label">Month {month}</span>
                  <span className="td-dial__name">{data.title}</span>
                </p>
                <span className="td-dial__ring" aria-hidden="true">
                  <svg viewBox="0 0 72 72">
                    <circle className="td-dial__ring-track" cx="36" cy="36" r="30" />
                    <circle
                      className="td-dial__ring-fill"
                      cx="36"
                      cy="36"
                      r="30"
                      pathLength="1"
                      style={{ strokeDashoffset: 1 - month / LAST }}
                    />
                  </svg>
                  <b>{month}<small>/{LAST}</small></b>
                </span>
              </div>
              <p className="td-dial__summary">{data.summary}</p>
            </div>
            <div className="td-dial__foot">
              <span className="td-dial__count">{count} milestones</span>
              <Link to={ROUTES.month(month)} className="td-btn td-btn--sm" onClick={() => interact('tap', 'light')}>
                Open month {month}
                <Icon name="arrow-right" size={16} weight="bold" />
              </Link>
            </div>
          </div>
        </div>
      </Reveal>

      <div className="td-dial__strip-wrap">
        <span className="td-dial__lens" aria-hidden="true" />
        <div
          ref={stripRef}
          className="td-dial__strip"
          tabIndex={0}
          role="slider"
          aria-label="Month"
          aria-valuemin={1}
          aria-valuemax={LAST}
          aria-valuenow={month}
          aria-valuetext={`Month ${month}: ${data.title}`}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
        >
          <div className="td-dial__track">
            {milestones.map((entry, index) => (
              <button
                key={entry.month}
                ref={(node) => { itemRefs.current[index] = node; }}
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                data-month={entry.month}
                className={`td-dial__item${entry.month === month ? ' is-on' : ''}${BIRTHDAYS[entry.month] ? ' is-birthday' : ''}`}
                onClick={(event) => { if (event.nativeEvent.pointerType !== 'mouse') go(entry.month); }}
              >
                <span className="td-dial__number">{entry.month}</span>
                <span className="td-dial__tick" />
                {BIRTHDAYS[entry.month] && <span className="td-dial__cap">{BIRTHDAYS[entry.month]}</span>}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default MonthDial;
