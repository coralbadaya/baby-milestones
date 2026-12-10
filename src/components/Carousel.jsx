import { Children, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Icon from './Icon';
import '../styles/carousel.css';

/**
 * One slide at a time, swiped sideways. The browser does the snapping; this
 * adds what a carousel owes people who cannot swipe: arrow keys, previous and
 * next buttons, a spoken position, and a count.
 *
 * `label` names the whole set ("Month 10 photos"); `slideName` names one
 * ("Photo"), so a screen reader hears "Photo 2 of 5". `count` is how the
 * position is shown: 'dots' (a number once there are many), 'number', or
 * 'none' when the owner shows it.
 */
function Carousel({
  children,
  label,
  slideName = 'Slide',
  startAt = 0,
  onChange,
  count = 'dots',
  className = '',
}) {
  const slides = Children.toArray(children);
  const total = slides.length;
  const trackRef = useRef(null);
  const frame = useRef(0);
  const [active, setActive] = useState(Math.min(Math.max(startAt, 0), Math.max(total - 1, 0)));
  const shown = Math.min(active, Math.max(total - 1, 0));

  // Open on the slide that was asked for, without a visible scroll.
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (track) track.scrollLeft = startAt * track.clientWidth;
    // Only on first show.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const onScroll = () => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        if (!track.clientWidth) return;
        setActive(Math.round(track.scrollLeft / track.clientWidth));
      });
    };
    track.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      track.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  useEffect(() => {
    onChange?.(shown);
    // Tell the owner when the slide changes, not when the owner re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  const go = useCallback((index) => {
    const track = trackRef.current;
    if (!track) return;
    const next = Math.min(Math.max(index, 0), total - 1);
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({ left: next * track.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  }, [total]);

  const onKeyDown = (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(shown - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(shown + 1);
    }
  };

  if (!total) return null;
  const many = total > 1;

  return (
    <div className={`carousel${className ? ` ${className}` : ''}`}>
      <div
        ref={trackRef}
        className="carousel__track"
        role="group"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={many ? 0 : undefined}
        onKeyDown={many ? onKeyDown : undefined}
      >
        {slides.map((slide, index) => (
          <div
            key={slide.key ?? index}
            className="carousel__slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`${slideName} ${index + 1} of ${total}`}
            aria-hidden={index === shown ? undefined : 'true'}
          >
            {slide}
          </div>
        ))}
      </div>

      {many && (
        <>
          <button
            type="button"
            className="carousel__nav carousel__nav--prev"
            onClick={() => go(shown - 1)}
            disabled={shown === 0}
            aria-label={`Previous ${slideName.toLowerCase()}`}
          >
            <Icon name="caret-left" size={18} weight="bold" />
          </button>
          <button
            type="button"
            className="carousel__nav carousel__nav--next"
            onClick={() => go(shown + 1)}
            disabled={shown === total - 1}
            aria-label={`Next ${slideName.toLowerCase()}`}
          >
            <Icon name="caret-right" size={18} weight="bold" />
          </button>
          {count === 'none' ? null : count === 'dots' && total <= 8 ? (
            <span className="carousel__dots" aria-hidden="true">
              {slides.map((slide, index) => (
                <span
                  key={slide.key ?? index}
                  className={`carousel__dot${index === shown ? ' carousel__dot--on' : ''}`}
                />
              ))}
            </span>
          ) : (
            <span className="carousel__count" aria-hidden="true">{shown + 1} / {total}</span>
          )}
          <span className="sr-only" aria-live="polite">
            {slideName} {shown + 1} of {total}
          </span>
        </>
      )}
    </div>
  );
}

export default Carousel;
