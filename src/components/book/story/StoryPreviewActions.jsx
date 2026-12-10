import { Link } from 'react-router-dom';
import { ROUTES } from '../../../routes';
import ShareStoryButton from '../ShareStoryButton';
import { PlusExportPanel } from '../PlusExtras';

/** What to do with a written story. `leading` goes first, for "Read it aloud". */
function StoryPreviewActions({ story, isPlus, onOpenBook, leading = null }) {
  if (!story) return null;

  return (
    <div className="baby-book-story-actions">
      {leading}
      <button
        type="button"
        className="baby-book-btn baby-book-btn--primary"
        onClick={onOpenBook}
      >
        Open in Flipbook
      </button>
      <ShareStoryButton story={story} isPlus={isPlus} />
      <PlusExportPanel storyId={story.id} isPlus={isPlus} />
      {!isPlus && (
        <Link to={ROUTES.premium} className="baby-book-btn baby-book-btn--ghost">
          Upgrade for full book
        </Link>
      )}
    </div>
  );
}

export default StoryPreviewActions;
