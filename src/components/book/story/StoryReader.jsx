import { PAGE_TYPE_LABELS } from '../../../utils/storyGeneration';
import { getStoryLanguage } from '../../../constants/storyLanguages';
import Carousel from '../../Carousel';
import Icon from '../../Icon';
import BookSheet from '../BookSheet';

/**
 * The story, a page at a time, in large type. Read aloud and the choice of
 * voice sit at the bottom, in reach of a thumb.
 */
function StoryReader({
  story,
  variants,
  language,
  onLanguageChange,
  narrating = false,
  canReadAloud = false,
  onReadAloud,
  voiceLabel = 'Storyteller',
  onChooseVoice,
  onClose,
}) {
  if (!story) return null;

  const written = Object.keys(variants || {});
  const variant = variants?.[language] ?? { title: story.title, pages: story.pages };
  const pages = (variant?.pages || story.pages || []).filter((page) => page?.text);
  const title = variant?.title || story.title;

  return (
    <BookSheet
      title={title}
      onClose={onClose}
      size="tall"
      className="book-reader"
      footer={(
        <div className="book-reader__controls">
          <button
            type="button"
            className="baby-book-btn baby-book-btn--primary"
            onClick={onReadAloud}
            disabled={!narrating && !canReadAloud}
            data-autofocus
          >
            <Icon name={narrating ? 'stop' : 'play'} size={16} weight="fill" />
            {narrating ? 'Stop reading' : 'Read aloud'}
          </button>
          <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={onChooseVoice}>
            Voice: {voiceLabel}
          </button>
        </div>
      )}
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

      {pages.length > 0 ? (
        <Carousel
          key={`${story.id}:${language}`}
          label={title}
          slideName="Page"
          count="number"
          className="book-reader__carousel"
        >
          {pages.map((page, index) => (
            <article key={index} className="book-reader__page">
              <p className="book-reader__label">{PAGE_TYPE_LABELS[page.type] || 'Page'}</p>
              <p className={`baby-book-story-text book-reader__text${page.type === 'opening' ? ' baby-book-story-text--opening' : ''}`}>
                {page.type === 'opening' ? <em>{page.text}</em> : page.text}
              </p>
              {page.culturalCaption && (
                <p className="baby-book-story-page__caption">
                  Cultural idiom: <em>{page.culturalCaption}</em>
                </p>
              )}
            </article>
          ))}
        </Carousel>
      ) : (
        <p className="baby-book-section-sub">This story has no pages to show yet.</p>
      )}
    </BookSheet>
  );
}

export default StoryReader;
