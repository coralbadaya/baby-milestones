import { Link } from 'react-router-dom';
import { ROUTES } from '../../routes';
import { getMonthlyChapterReminder } from '../../utils/bookReminders';
import { defaultBookStoryMonth } from '../../utils/bookStoryMonth';
import { useAuth } from '../../context/AuthContext';
import Icon from '../Icon';
import { useMonthlyAlbum } from '../../hooks/useMonthlyAlbum';
import BookHomeHero from './home/BookHomeHero';
import BookMonthList from './home/BookMonthList';

const JOBS = [
  {
    id: 'home',
    title: 'Home',
    desc: 'This page. The year so far, and this month’s reminder.',
    icon: 'home',
    tone: 'lilac',
  },
  {
    id: 'stories',
    title: 'Stories',
    desc: 'An illustrated story for one month. Choose the dream, the language, and the voice, then read it aloud.',
    icon: 'book-open',
    tone: 'sky',
  },
  {
    id: 'ideas',
    title: 'Ideas',
    desc: 'A keepsake page from photos you already have: a festival, a growth chart, an alphabet, or a letter.',
    icon: 'sparkles',
    tone: 'gold',
  },
  {
    id: 'book',
    title: 'Flipbook',
    desc: 'The year as a book you turn. Change the look, make a video, or download a copy.',
    icon: 'books',
    tone: 'coral',
  },
  {
    id: 'family',
    title: 'Family',
    desc: 'Invite someone to leave a voice message, and write a letter to open at 18.',
    icon: 'users',
    tone: 'rose',
  },
];

const SYNC_SAVED = 'Photos, stories, voice messages, and the letter are saved to this account. Edits you make inside the flipbook stay in this browser.';

function JobRow({ job, onOpen }) {
  const body = (
    <>
      <span className={`baby-book-tile baby-book-tile--${job.tone}`} aria-hidden="true">
        <Icon name={job.icon} size={22} />
      </span>
      <span className="baby-book-job__copy">
        <span className="baby-book-job__title">{job.title}</span>
        <span className="baby-book-job__desc">{job.desc}</span>
      </span>
    </>
  );

  if (job.id === 'home') {
    return (
      <div className="baby-book-job baby-book-glass baby-book-job--current" aria-current="page">
        {body}
      </div>
    );
  }

  return (
    <button type="button" className="baby-book-job baby-book-glass" onClick={() => onOpen(job.id)}>
      {body}
    </button>
  );
}

function BookHomeTab({ birthDate, babyName, currentMonth, onNavigateTab, onOpenStories }) {
  const reminder = getMonthlyChapterReminder(birthDate, babyName);
  const { photos } = useMonthlyAlbum();
  const { user, loading: authLoading } = useAuth();
  const memoryCount = photos.filter((p) => p.data_url).length;
  const storyMonth = defaultBookStoryMonth(currentMonth);

  const openJob = (tab) => {
    if (tab === 'stories') {
      onOpenStories(storyMonth);
      return;
    }
    onNavigateTab(tab);
  };

  return (
    <div className="baby-book-home">
      <BookHomeHero
        babyName={babyName}
        currentMonth={currentMonth}
        memoryCount={memoryCount}
      />

      <section className="baby-book-home__jobs" aria-labelledby="baby-book-jobs-heading">
        <h2 id="baby-book-jobs-heading" className="baby-book-section-title">What you can do here</h2>
        <ul className="baby-book-jobs">
          {JOBS.map((job) => (
            <li key={job.id}>
              <JobRow job={job} onOpen={openJob} />
            </li>
          ))}
        </ul>
        {!authLoading && (
          <p className="baby-book-section-sub baby-book-home__sync">
            {user ? SYNC_SAVED : (
              <>
                <Link to={ROUTES.login} className="baby-book-studio__link">Sign in</Link>
                {' to keep photos, stories, and the letter on your account. Right now they stay in this browser.'}
              </>
            )}
          </p>
        )}
      </section>

      <div className="baby-book-banner baby-book-glass baby-book-home__reminder">
        <span className="baby-book-tile baby-book-tile--gold" aria-hidden="true">
          <Icon name="calendar" size={22} />
        </span>
        <p className="baby-book-banner__text">{reminder.message}</p>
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
