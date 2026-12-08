import { Link } from 'react-router-dom';
import { ROUTES } from '../../routes';
import { getMonthlyChapterReminder } from '../../utils/bookReminders';
import { defaultBookStoryMonth } from '../../utils/bookStoryMonth';
import { useAuth } from '../../context/AuthContext';
import { useMonthlyAlbum } from '../../hooks/useMonthlyAlbum';
import BookHomeHero from './home/BookHomeHero';
import BookMonthList from './home/BookMonthList';

const SYNC_SAVED = 'Saved to this account. Flipbook edits stay in this browser.';

function BookHomeTab({ birthDate, babyName, currentMonth, onOpenStories }) {
  const reminder = getMonthlyChapterReminder(birthDate, babyName);
  const { photos } = useMonthlyAlbum();
  const { user, loading: authLoading } = useAuth();
  const memoryCount = photos.filter((p) => p.data_url).length;
  const storyMonth = defaultBookStoryMonth(currentMonth);

  return (
    <div className="baby-book-home">
      <BookHomeHero
        babyName={babyName}
        currentMonth={currentMonth}
        memoryCount={memoryCount}
      />

      {!authLoading && (
        <p className="baby-book-section-sub baby-book-home__sync">
          {user ? SYNC_SAVED : (
            <>
              <Link to={ROUTES.login} className="baby-book-studio__link">Sign in</Link>
              {' to keep photos, stories, and the letter.'}
            </>
          )}
        </p>
      )}

      <div className="baby-book-home__reminder">
        {!reminder.monthTurn && (
          <p className="baby-book-banner__text">{reminder.message}</p>
        )}
        <button
          type="button"
          className="baby-book-btn baby-book-btn--primary"
          onClick={() => onOpenStories(storyMonth)}
        >
          {reminder.monthTurn ? `Write month ${storyMonth}'s story` : 'Open Stories'}
        </button>
      </div>

      <BookMonthList
        currentMonth={currentMonth}
        onSelectMonth={onOpenStories}
      />

      {!birthDate && (
        <p className="baby-book-section-sub baby-book-home__hint">
          <Link to={ROUTES.home} className="baby-book-studio__link">
            Add birth date on Today
          </Link>
          {' '}to personalize reminders and stories.
        </p>
      )}
    </div>
  );
}

export default BookHomeTab;
