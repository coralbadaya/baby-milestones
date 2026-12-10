import { PAGE_TYPE_LABELS } from '../../../utils/storyGeneration';

/** The story itself: its title and its pages, in the language chosen. */
function StoryPreviewPanel({ story, activeLanguage, languageVariants }) {
  if (!story) return null;

  const variant = languageVariants?.[activeLanguage]
    ?? (story.language_variants?.[activeLanguage])
    ?? { title: story.title, pages: story.pages };

  const pages = variant?.pages || story.pages || [];

  return (
    <div className="baby-book-story-preview">
      <p className="baby-book-story-preview__title">{variant.title || story.title}</p>

      <div className="baby-book-story-pages">
        {pages.map((page, i) => (
          <article key={i} className="baby-book-story-page">
            <span className="baby-book-story-page__label">
              {PAGE_TYPE_LABELS[page.type] || 'Page'}
            </span>
            <p className={`baby-book-story-text${page.type === 'opening' ? ' baby-book-story-text--opening' : ''}`}>
              {page.type === 'opening' ? <em>{page.text}</em> : page.text}
            </p>
            {page.culturalCaption && (
              <p className="baby-book-story-page__caption">
                Cultural idiom: <em>{page.culturalCaption}</em>
              </p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

export default StoryPreviewPanel;
