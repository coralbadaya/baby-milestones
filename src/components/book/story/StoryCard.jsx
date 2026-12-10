import { Link } from 'react-router-dom';
import { ROUTES } from '../../../routes';
import { storyOpening } from '../../../utils/storyStyleLine';
import Icon from '../../Icon';
import BookLink from '../BookLink';
import ShareStoryButton from '../ShareStoryButton';
import { PlusExportPanel } from '../PlusExtras';

const KIND_TAG = {
  default: 'Sample story',
  draft: 'Your words · on this phone',
};

/**
 * A month's story. Every month has one: the parent's saved story, their
 * edits kept in this browser, or the month's sample, marked as such. It can
 * be read, edited, or written again from the month's photos.
 */
function StoryCard({
  month,
  story,
  kind = 'saved',
  variants,
  language,
  styleLine,
  allowance,
  canWrite = true,
  writing = false,
  error = null,
  main = true,
  isPlus = false,
  narrating = false,
  canReadAloud = false,
  onWrite,
  onEditStyle,
  onEdit,
  onRead,
  onReadAloud,
}) {
  const lead = main ? ' baby-book-btn--primary' : '';

  if (writing) {
    return (
      <section className="book-story baby-book-glass" aria-labelledby="month-story-heading" aria-busy="true">
        <h2 id="month-story-heading" className="book-story__heading">Story</h2>
        <p className="book-story__status" role="status">Writing month {month}’s story from your photos…</p>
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
  const title = (saved && variants?.[language]?.title) || story?.title;
  const opening = storyOpening(story, saved ? variants : null, language);
  const tag = KIND_TAG[kind];

  return (
    <section
      className={`book-story baby-book-glass${saved ? ' book-story--written' : ''} book-story--${kind}`}
      aria-labelledby="month-story-heading"
    >
      <div className="book-story__top">
        <h2 id="month-story-heading" className="book-story__heading">Story</h2>
        {tag && <span className={`book-story__tag book-story__tag--${kind}`}>{tag}</span>}
      </div>
      <p className="book-story__title">{title}</p>
      {opening && <p className="book-story__opening">{opening}</p>}
      {kind === 'default' && (
        <p className="book-story__hint">
          Every month starts with this story. Edit it into your own words, or have one written from your photos.
        </p>
      )}

      <button type="button" className={`baby-book-btn${lead} book-story__main`} onClick={onRead}>
        <Icon name="book-open" size={18} />
        Read the story
      </button>

      <div className="book-story__actions">
        <button
          type="button"
          className="book-action"
          onClick={onReadAloud}
          disabled={!narrating && !canReadAloud}
        >
          <Icon name={narrating ? 'stop' : 'play'} size={20} weight="fill" />
          {narrating ? 'Stop' : 'Read aloud'}
        </button>
        <button type="button" className="book-action" onClick={onEdit}>
          <Icon name="pencil" size={20} />
          Edit
        </button>
        {saved ? (
          <ShareStoryButton story={story} isPlus={isPlus} className="book-action" icon>
            Share
          </ShareStoryButton>
        ) : (
          <BookLink to={ROUTES.babyBookTab('book')} className="book-action">
            <Icon name="books" size={20} />
            Flipbook
          </BookLink>
        )}
      </div>

      {error && <p className="baby-book-studio__error" role="alert">{error}</p>}

      <div className="book-story__write">
        {canWrite ? (
          <button type="button" className="book-story__write-btn" onClick={onWrite}>
            <span className="baby-book-tile baby-book-tile--lilac" aria-hidden="true">
              <Icon name="sparkles" size={18} />
            </span>
            <span className="book-story__write-copy">
              <span className="book-story__write-label">
                {error ? 'Try again' : saved ? 'Write a new one from my photos' : 'Write one from my photos'}
              </span>
              <span className="book-story__write-sub">{styleLine}</span>
            </span>
          </button>
        ) : (
          <Link to={ROUTES.premium} className="book-story__write-btn">
            <span className="baby-book-tile baby-book-tile--gold" aria-hidden="true">
              <Icon name="sparkles" size={18} />
            </span>
            <span className="book-story__write-copy">
              <span className="book-story__write-label">Get unlimited stories</span>
              <span className="book-story__write-sub">Have a story written from your photos.</span>
            </span>
          </Link>
        )}
        <button type="button" className="book-style-row__edit book-story__style" onClick={onEditStyle}>
          Style
        </button>
      </div>
      {saved && <PlusExportPanel storyId={story.id} isPlus={isPlus} />}
      {allowance && <p className="book-story__allowance">{allowance}</p>}
    </section>
  );
}

export default StoryCard;
