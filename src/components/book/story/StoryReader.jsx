import { useEffect, useRef, useState } from 'react';
import { PAGE_TYPE_LABELS } from '../../../utils/storyGeneration';
import { getStoryLanguage } from '../../../constants/storyLanguages';
import Icon from '../../Icon';
import BookSheet from '../BookSheet';

const SWIPE = 44;

/**
 * The story as a storybook: one page at a time, each with a picture from the
 * month, and a player in reach of a thumb. Pages turn with the voice, or by
 * swiping, the arrow keys, or the buttons. Start again plays it from the top.
 *
 * `player` is the read-aloud player (`useStoryPlayer`): the page shown is the
 * page it is on. `pictures` are the month's own photos; `sample` stands in
 * for a month with none, and is marked as a sample.
 *
 * On the Album journey (`onPastEnd`, `onBeforeStart`) the arrow keys turn the
 * pages wherever focus is in the reader, and → past the last page (← before
 * the first) moves the journey on (back).
 */
function StoryReader({
  story,
  variants,
  language,
  onLanguageChange,
  month,
  pictures = [],
  sample = null,
  player,
  voiceLabel = 'Warm',
  onChooseVoice,
  onClose,
  onPastEnd,
  onBeforeStart,
}) {
  const touch = useRef(null);
  // Where the reader is, for the arrow keys below (worked out again further down for the page).
  const keyTotal = ((variants?.[language]?.pages) || story?.pages || []).filter((page) => page?.text).length;
  const keyAt = Math.min(player.page, Math.max(keyTotal - 1, 0));
  const onJourney = Boolean(onPastEnd || onBeforeStart);
  const { seek } = player;
  useEffect(() => {
    if (!onJourney) return undefined;
    const onKey = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      if (event.target?.closest?.('input, textarea, select, [role="tablist"]')) return;
      // The voice sheet can sit over the reader; its keys are its own.
      if (document.querySelectorAll('.kid-backdrop').length > 1) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'ArrowRight') {
        if (keyAt >= keyTotal - 1) onPastEnd?.();
        else seek(keyAt + 1);
      } else if (keyAt <= 0) {
        onBeforeStart?.();
      } else {
        seek(keyAt - 1);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onJourney, onPastEnd, onBeforeStart, seek, keyAt, keyTotal]);
  // Which way the page came from, for the turn.
  const [seen, setSeen] = useState(player.page);
  const [turn, setTurn] = useState('next');
  if (seen !== player.page) {
    setTurn(player.page > seen ? 'next' : 'back');
    setSeen(player.page);
  }

  if (!story) return null;

  const written = Object.keys(variants || {});
  const variant = variants?.[language] ?? { title: story.title, pages: story.pages };
  const pages = (variant?.pages || story.pages || []).filter((page) => page?.text);
  const title = variant?.title || story.title;
  const total = pages.length;
  const at = Math.min(player.page, Math.max(total - 1, 0));
  const page = pages[at];
  const { status } = player;
  const reading = status === 'playing' || status === 'loading';

  const own = pictures.length ? pictures[at % pictures.length] : null;
  const art = own ? { src: own.data_url, sample: false } : sample ? { src: sample.cover, sample: true } : null;

  const go = (next) => {
    if (next < 0 || next >= total) return;
    player.seek(next);
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); go(at + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(at - 1); }
  };

  const playLabel = reading
    ? 'Pause'
    : status === 'paused' ? 'Carry on reading' : status === 'ended' ? 'Read it again' : 'Read aloud';

  return (
    <BookSheet
      title={title}
      onClose={onClose}
      size="tall"
      className="book-reader"
      footer={total > 0 ? (
        <div className="reader-controls">
          <button type="button" className="reader-ctl" onClick={() => player.play(0)} aria-label="Start again from the first page">
            <Icon name="restart" size={20} weight="bold" />
          </button>
          <button type="button" className="reader-ctl" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous page">
            <Icon name="skip-back" size={20} weight="fill" />
          </button>
          <button
            type="button"
            className={`reader-play${status === 'loading' ? ' reader-play--loading' : ''}`}
            onClick={player.toggle}
            aria-label={playLabel}
            data-autofocus
          >
            <Icon name={reading ? 'pause' : 'play'} size={26} weight="fill" />
          </button>
          <button type="button" className="reader-ctl" onClick={() => go(at + 1)} disabled={at >= total - 1} aria-label="Next page">
            <Icon name="skip-forward" size={20} weight="fill" />
          </button>
          <button type="button" className="reader-voice" onClick={onChooseVoice} aria-label={`Voice: ${voiceLabel}. Change the voice`}>
            <Icon name="headphones" size={18} />
            <span>{voiceLabel}</span>
          </button>
        </div>
      ) : null}
    >
      {written.length > 1 && (
        <div className="baby-book-pill-row book-reader__languages" role="group" aria-label="Story language">
          {written.map((code) => (
            <button
              key={code}
              type="button"
              className={`baby-book-pill${code === language ? ' baby-book-pill--active' : ''}`}
              aria-pressed={code === language}
              onClick={() => onLanguageChange?.(code)}
            >
              {getStoryLanguage(code).nativeLabel}
            </button>
          ))}
        </div>
      )}

      {total > 0 ? (
        <>
          <div className="reader-progress" aria-hidden="true">
            {pages.map((_, index) => (
              <span
                key={index}
                className={`reader-progress__step${index < at ? ' is-done' : ''}${index === at ? ' is-now' : ''}${index === at && status === 'playing' ? ' is-reading' : ''}`}
              />
            ))}
          </div>

          <div
            className="reader-stage"
            role="group"
            aria-roledescription="story page"
            aria-label={`Page ${at + 1} of ${total}`}
            tabIndex={0}
            onKeyDown={onKeyDown}
            onPointerDown={(event) => { touch.current = { x: event.clientX, y: event.clientY }; }}
            onPointerUp={(event) => {
              const from = touch.current;
              touch.current = null;
              if (!from) return;
              const dx = event.clientX - from.x;
              if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(event.clientY - from.y)) return;
              go(dx < 0 ? at + 1 : at - 1);
            }}
            onPointerCancel={() => { touch.current = null; }}
          >
            {/* The picture stays while the words turn, unless the page has another picture. */}
            <div key={art?.src || 'plain'} className={`reader-page__art${art ? '' : ' reader-page__art--plain'}`}>
              {art ? (
                <img src={art.src} alt="" decoding="async" draggable="false" />
              ) : (
                <span aria-hidden="true">{month}</span>
              )}
              {art?.sample && <span className="book-chip reader-page__sample">Sample photo</span>}
            </div>
            <article key={`${language}:${at}`} className={`reader-page reader-page--${turn}`}>
              <p className="book-reader__label">
                {PAGE_TYPE_LABELS[page.type] || 'Story'}
                <span> · {at + 1} of {total}</span>
              </p>
              {/* While the voice reads, a screen reader is not asked to read too. */}
              <p
                className={`baby-book-story-text book-reader__text${page.type === 'opening' ? ' baby-book-story-text--opening' : ''}`}
                aria-live={reading ? 'off' : 'polite'}
                lang={language}
              >
                {page.text}
              </p>
              {page.culturalCaption && (
                <p className="baby-book-story-page__caption">
                  Cultural idiom: <em>{page.culturalCaption}</em>
                </p>
              )}
            </article>
          </div>
          {player.notice && <p className="story-notice" role="status">{player.notice}</p>}
        </>
      ) : (
        <p className="baby-book-section-sub">This story has no pages to show yet.</p>
      )}
    </BookSheet>
  );
}

export default StoryReader;
