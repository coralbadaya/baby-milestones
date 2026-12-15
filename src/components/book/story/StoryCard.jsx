import { Link } from 'react-router-dom';
import { ROUTES } from '../../../routes';
import { PAGE_TYPE_LABELS } from '../../../utils/storyGeneration';
import { storyReadMinutes } from '../../../utils/storyVoicePref';
import Icon from '../../Icon';
import BookLink from '../BookLink';

/**
 * A month's story, as something to use: listen to it, read it, make it your
 * own, and see where it goes (the album, bedtime, the family). Every month
 * has a story from the start; it becomes the parent's when they edit it or
 * have one written.
 *
 * `player` is the read-aloud player the page shares with the reader, so the
 * card shows what is being read. `photo` is the month's own picture, if any.
 */
function StoryCard({
  month,
  story,
  kind = 'saved',
  variants,
  language,
  allowance,
  canWrite = true,
  writing = false,
  error = null,
  photo = null,
  player,
  voiceLabel = 'Warm',
  onRead,
  onListen,
  onEdit,
  onWrite,
  onVoice,
  onShare,
}) {
  if (writing) {
    return (
      <section className="book-story baby-book-glass" aria-labelledby="month-story-heading" aria-busy="true">
        <h2 id="month-story-heading" className="book-story__heading">Month {month}’s story</h2>
        <p className="book-story__status" role="status">Writing month {month}’s story from your notes and photos…</p>
        <div className="book-shimmer" aria-hidden="true">
          <span className="book-shimmer__line book-shimmer__line--title" />
          <span className="book-shimmer__line" />
          <span className="book-shimmer__line" />
          <span className="book-shimmer__line book-shimmer__line--short" />
        </div>
      </section>
    );
  }

  const saved = kind === 'saved';
  const mine = kind !== 'default';
  const variant = (saved && variants?.[language]) || story;
  const title = variant?.title || story?.title;
  const pages = (variant?.pages || story?.pages || []).filter((page) => page?.text);
  const minutes = storyReadMinutes(pages);

  const status = player?.status || 'idle';
  const reading = status === 'playing' || status === 'loading';
  const listenLabel = reading ? 'Pause' : status === 'paused' ? 'Carry on' : status === 'ended' ? 'Listen again' : 'Listen';

  return (
    <section
      className={`book-story baby-book-glass${saved ? ' book-story--written' : ''} book-story--${kind}`}
      aria-labelledby="month-story-heading"
    >
      <div className="story-hero">
        <div className={`story-hero__art${photo ? '' : ' story-hero__art--plain'}`} aria-hidden="true">
          {photo ? <img src={photo.src} alt="" decoding="async" /> : <span>{month}</span>}
          {reading && (
            <span className="story-bars">
              <i /><i /><i /><i />
            </span>
          )}
        </div>
        <div className="story-hero__copy">
          <h2 id="month-story-heading" className="book-story__heading">Month {month}’s story</h2>
          <p className="book-story__title">{title}</p>
          <p className="story-hero__meta">
            {pages.length} {pages.length === 1 ? 'page' : 'pages'} · {minutes} min aloud
            {kind === 'draft' ? ' · saved on this phone' : ''}
          </p>
        </div>
      </div>

      <div className="story-hero__buttons">
        <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={onListen} disabled={!pages.length}>
          <Icon name={reading ? 'pause' : 'play'} size={18} weight="fill" />
          {listenLabel}
        </button>
        <button type="button" className="baby-book-btn" onClick={() => onRead(0)} disabled={!pages.length}>
          <Icon name="book-open" size={18} />
          Read
        </button>
      </div>
      {player?.notice && <p className="story-notice" role="status">{player.notice}</p>}

      {/* The story's pages, side by side: a tap opens the reader on that page. */}
      <ol className="story-strip" aria-label="Pages of this story">
        {pages.map((page, index) => (
          <li key={index}>
            <button
              type="button"
              className={`story-leaf${reading && player.page === index ? ' story-leaf--reading' : ''}`}
              onClick={() => onRead(index)}
              aria-label={`Open page ${index + 1} of ${pages.length}`}
            >
              <span className="story-leaf__top">
                <span className="story-leaf__n">{index + 1}</span>
                {PAGE_TYPE_LABELS[page.type] || 'Story'}
              </span>
              <span className="story-leaf__text">{page.text}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="story-make">
        <button type="button" className="story-make__btn" onClick={onEdit}>
          <span className="baby-book-tile baby-book-tile--coral" aria-hidden="true"><Icon name="pencil" size={18} /></span>
          <span className="story-make__copy">
            <strong>Edit the words</strong>
            <span>{mine ? 'Change any line' : 'Make it sound like you'}</span>
          </span>
        </button>
        {canWrite ? (
          <button type="button" className="story-make__btn" onClick={onWrite}>
            <span className="baby-book-tile baby-book-tile--lilac" aria-hidden="true"><Icon name="sparkles" size={18} /></span>
            <span className="story-make__copy">
              <strong>{mine ? 'Write a new one' : 'Write it with AI'}</strong>
              <span>From your notes and photos</span>
            </span>
          </button>
        ) : (
          <Link to={ROUTES.premium} className="story-make__btn">
            <span className="baby-book-tile baby-book-tile--gold" aria-hidden="true"><Icon name="sparkles" size={18} /></span>
            <span className="story-make__copy">
              <strong>Get unlimited stories</strong>
              <span>Written from your notes and photos</span>
            </span>
          </Link>
        )}
      </div>
      {error && <p className="baby-book-studio__error" role="alert">{error}</p>}

      <h3 className="story-uses__heading">Where this story goes</h3>
      <ul className="story-uses">
        <li>
          {mine ? (
            <BookLink to={ROUTES.babyBookTab('book')} className="story-use">
              <span className="baby-book-tile baby-book-tile--gold" aria-hidden="true"><Icon name="books" size={18} /></span>
              <span className="story-use__copy">
                <strong>In your album</strong>
                <span>Printed beside month {month}’s photo</span>
              </span>
              <Icon name="caret-right" size={16} className="story-use__go" />
            </BookLink>
          ) : (
            <button type="button" className="story-use" onClick={onEdit}>
              <span className="baby-book-tile baby-book-tile--gold" aria-hidden="true"><Icon name="books" size={18} /></span>
              <span className="story-use__copy">
                <strong>Into your album</strong>
                <span>Make it yours and it is printed on month {month}’s page</span>
              </span>
              <Icon name="caret-right" size={16} className="story-use__go" />
            </button>
          )}
        </li>
        <li>
          <button type="button" className="story-use" onClick={onVoice}>
            <span className="baby-book-tile baby-book-tile--sky" aria-hidden="true"><Icon name="headphones" size={18} /></span>
            <span className="story-use__copy">
              <strong>At bedtime</strong>
              <span>Read aloud by {voiceLabel === 'Your voice' ? 'your own voice' : `the ${voiceLabel} storyteller`}. Change the voice</span>
            </span>
            <Icon name="caret-right" size={16} className="story-use__go" />
          </button>
        </li>
        <li>
          <button type="button" className="story-use" onClick={onShare}>
            <span className="baby-book-tile baby-book-tile--mint" aria-hidden="true"><Icon name="share-network" size={18} /></span>
            <span className="story-use__copy">
              <strong>Keep and share</strong>
              <span>A picture, a page to print, the sound, or the words</span>
            </span>
            <Icon name="caret-right" size={16} className="story-use__go" />
          </button>
        </li>
      </ul>
      {allowance && <p className="book-story__allowance">{allowance}</p>}
    </section>
  );
}

export default StoryCard;
