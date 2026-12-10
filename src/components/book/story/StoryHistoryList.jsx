import { clampBookMonth } from '../../../utils/bookStoryMonth';

/** Every story written so far, newest first. One written for a month says which. */
function StoryHistoryList({ stories = [], activeStoryId, onSelect }) {
  if (stories.length === 0) return null;

  return (
    <section className="baby-book-studio__section" aria-labelledby="story-history-heading">
      <h2 id="story-history-heading" className="baby-book-studio__section-title">Stories you have written</h2>
      <ul className="baby-book-story-history">
        {stories.map((s) => {
          const month = clampBookMonth(s.story_month);
          const date = s.created_at ? new Date(s.created_at).toLocaleDateString() : '';
          return (
            <li key={s.id}>
              <button
                type="button"
                className={`baby-book-story-history__btn baby-book-glass${activeStoryId === s.id ? ' baby-book-story-history__btn--active' : ''}`}
                onClick={() => onSelect(s)}
              >
                <span className="baby-book-story-history__title">{s.title}</span>
                {(month || date) && (
                  <span className="baby-book-story-history__date">
                    {[month ? `Month ${month}` : '', date].filter(Boolean).join(' · ')}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default StoryHistoryList;
