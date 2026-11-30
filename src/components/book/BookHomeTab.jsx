import { Link } from 'react-router-dom';
import { ROUTES } from '../../routes';
import { getMonthlyChapterReminder } from '../../utils/bookReminders';
import Icon from '../Icon';
import { useMonthlyAlbum } from '../../hooks/useMonthlyAlbum';
import BookHomeHero from './home/BookHomeHero';
import BookAlbumHero from './home/BookAlbumHero';
import BookMonthList from './home/BookMonthList';

const FEATURE_CAROUSEL = [
  { title: 'Live language stories', tab: 'stories', desc: 'EN → हिन्दी → Español in one tap', icon: 'globe', tone: 'sky' },
  { title: '10 AI book ideas', tab: 'ideas', desc: 'From photos you already have', icon: 'sparkles', tone: 'gold' },
  { title: '3D parallax book', tab: 'book', desc: 'Depth planes with camera drift', icon: 'books', tone: 'coral' },
  { title: 'Family Circle', tab: 'family', desc: 'Voice blessings from grandparents', icon: 'users', tone: 'rose' },
  { title: 'Time Capsule', tab: 'family', desc: 'Sealed until age 18', icon: 'envelope', tone: 'lilac' },
];

function BookHomeTab({ birthDate, babyName, currentMonth, onNavigateTab }) {
  const reminder = getMonthlyChapterReminder(birthDate, babyName);
  const { photos } = useMonthlyAlbum();
  const memoryCount = photos.filter((p) => p.data_url).length;

  return (
    <div className="baby-book-home">
      <BookHomeHero
        babyName={babyName}
        currentMonth={currentMonth}
        memoryCount={memoryCount}
      />

      <div className="baby-book-banner baby-book-glass baby-book-home__reminder">
        <span className="baby-book-tile baby-book-tile--gold" aria-hidden="true">
          <Icon name="calendar" size={22} />
        </span>
        <p className="baby-book-banner__text">{reminder.message}</p>
        <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={() => onNavigateTab('stories')}>
          {reminder.monthTurn ? `Write month ${reminder.monthTurn}'s story` : 'Open Stories'}
        </button>
      </div>

      <BookAlbumHero currentMonth={currentMonth} onOpenBook={() => onNavigateTab('book')} />

      <h2 className="baby-book-section-title">New in Yarn Trails</h2>
      <div className="baby-book-carousel">
        {FEATURE_CAROUSEL.map((item) => (
          <button
            key={item.title}
            type="button"
            className="baby-book-carousel__item baby-book-glass"
            onClick={() => onNavigateTab(item.tab)}
          >
            <span className={`baby-book-tile baby-book-tile--${item.tone}`} aria-hidden="true">
              <Icon name={item.icon} size={22} />
            </span>
            <p className="baby-book-idea-card__title">{item.title}</p>
            <p className="baby-book-idea-card__desc">{item.desc}</p>
          </button>
        ))}
      </div>

      <BookMonthList
        currentMonth={currentMonth}
        onSelectMonth={() => onNavigateTab('stories')}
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
