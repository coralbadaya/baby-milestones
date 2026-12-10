import { Link } from 'react-router-dom';
import { ROUTES } from '../../../routes';
import { storyOpening } from '../../../utils/storyStyleLine';
import Icon from '../../Icon';
import BookLink from '../BookLink';
import ShareStoryButton from '../ShareStoryButton';
import { PlusExportPanel } from '../PlusExtras';

/**
 * A month's story, in whichever state it is in: not written, being written,
 * written, or failed. It carries the page's main button only once the month
 * has photos; before that, adding photos is the main thing to do.
 */
function StoryCard({
  month,
  story,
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
  onWriteAnother,
  onRead,
  onReadAloud,
}) {
  const lead = main ? ' baby-book-btn--primary' : '';

  if (writing) {
    return (
      <section className="book-story baby-book-glass" aria-labelledby="month-story-heading" aria-busy="true">
        <h2 id="month-story-heading" className="book-story__heading">Story</h2>
        <p className="book-story__status" role="status">Writing month {month}’s story…</p>
        <div className="book-shimmer" aria-hidden="true">
          <span className="book-shimmer__line book-shimmer__line--title" />
          <span className="book-shimmer__line" />
          <span className="book-shimmer__line" />
          <span className="book-shimmer__line book-shimmer__line--short" />
        </div>
      </section>
    );
  }

  if (story) {
    const title = variants?.[language]?.title || story.title;
    const opening = storyOpening(story, variants, language);
    return (
      <section className="book-story book-story--written baby-book-glass" aria-labelledby="month-story-heading">
        <h2 id="month-story-heading" className="book-story__heading">Story</h2>
        <p className="book-story__title">{title}</p>
        {opening && <p className="book-story__opening">{opening}</p>}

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
          <BookLink to={ROUTES.babyBookTab('book')} className="book-action">
            <Icon name="books" size={20} />
            Flipbook
          </BookLink>
          <ShareStoryButton story={story} isPlus={isPlus} className="book-action" icon>
            Share
          </ShareStoryButton>
        </div>

        {error && <p className="baby-book-studio__error" role="alert">{error}</p>}

        <div className="book-story__more">
          {canWrite ? (
            <button type="button" className="baby-book-studio__link" onClick={onWriteAnother}>
              Write a new story
            </button>
          ) : (
            <Link to={ROUTES.premium} className="baby-book-studio__link">Get unlimited stories</Link>
          )}
          <PlusExportPanel storyId={story.id} isPlus={isPlus} />
        </div>
        {allowance && <p className="book-story__allowance">{allowance}</p>}
      </section>
    );
  }

  return (
    <section className="book-story baby-book-glass" aria-labelledby="month-story-heading">
      <h2 id="month-story-heading" className="book-story__heading">Story</h2>
      <button type="button" className="book-style-row" onClick={onEditStyle}>
        <span className="baby-book-tile baby-book-tile--lilac" aria-hidden="true">
          <Icon name="palette" size={20} />
        </span>
        <span className="book-style-row__copy">
          <span className="book-style-row__label">Story style</span>
          <span className="book-style-row__value">{styleLine}</span>
        </span>
        <span className="book-style-row__edit">Edit</span>
      </button>

      {error && <p className="baby-book-studio__error" role="alert">{error}</p>}

      {canWrite ? (
        <button type="button" className={`baby-book-btn${lead} book-story__main`} onClick={onWrite}>
          {error ? 'Try again' : `Write month ${month}’s story`}
        </button>
      ) : (
        <Link to={ROUTES.premium} className={`baby-book-btn${lead} book-story__main`}>
          Get unlimited stories
        </Link>
      )}
      {allowance && <p className="book-story__allowance">{allowance}</p>}
    </section>
  );
}

export default StoryCard;
