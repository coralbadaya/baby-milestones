import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../routes';
import { getMonthlyChapterReminder } from '../../utils/bookReminders';
import { defaultBookStoryMonth, reminderStoryMonth } from '../../utils/bookStoryMonth';
import Icon from '../Icon';
import { useMonthlyAlbum } from '../../hooks/useMonthlyAlbum';
import BookHomeHero from './home/BookHomeHero';
import BookAlbumHero from './home/BookAlbumHero';
import BookMonthList from './home/BookMonthList';

const JOB_CARDS = [
  {
    title: 'Write this month’s story',
    tab: 'stories',
    desc: 'An illustrated story in your language. Unlimited while the promo is on.',
    opens: 'Opens Stories',
    icon: 'book-open',
    tone: 'sky',
  },
  {
    title: 'Turn photos into a page',
    tab: 'ideas',
    desc: 'Layouts from pictures you already have.',
    opens: 'Opens Ideas',
    icon: 'sparkles',
    tone: 'gold',
  },
  {
    title: 'Flip through the year',
    tab: 'book',
    desc: 'One page for each month. The full 3D book is open as a promo.',
    opens: 'Opens 3D Book',
    icon: 'books',
    tone: 'coral',
  },
  {
    title: 'Invite the people who love them',
    tab: 'family',
    desc: 'Voice blessings, and a letter sealed until 18.',
    opens: 'Opens Family',
    icon: 'users',
    tone: 'rose',
  },
];

function usePhoneLayout() {
  const [phone, setPhone] = useState(() => (
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : true
  ));

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = () => setPhone(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return phone;
}

function BookHomeTab({ birthDate, babyName, currentMonth, onNavigateTab, onOpenStories }) {
  const reminder = getMonthlyChapterReminder(birthDate, babyName);
  const { photos } = useMonthlyAlbum();
  const memoryCount = photos.filter((p) => p.data_url).length;
  const defaultStoryMonth = defaultBookStoryMonth(currentMonth);
  const reminderMonth = reminderStoryMonth(reminder.monthTurn, currentMonth);
  const phone = usePhoneLayout();
  const jobsRef = useRef(null);
  const [jobIndex, setJobIndex] = useState(0);

  const openJob = (tab) => {
    if (tab === 'stories') {
      onOpenStories(defaultStoryMonth);
      return;
    }
    onNavigateTab(tab);
  };

  const onJobsScroll = () => {
    const row = jobsRef.current;
    if (!row) return;
    const card = row.querySelector('.baby-book-carousel__item');
    if (!card) return;
    const width = card.getBoundingClientRect().width + 12;
    const next = Math.round(row.scrollLeft / width);
    setJobIndex(Math.max(0, Math.min(JOB_CARDS.length - 1, next)));
  };

  const scrollToJob = (index) => {
    const row = jobsRef.current;
    const card = row?.querySelectorAll('.baby-book-carousel__item')[index];
    if (!row || !card) return;
    row.scrollTo({ left: card.offsetLeft - row.offsetLeft, behavior: 'smooth' });
    setJobIndex(index);
  };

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
        <button
          type="button"
          className="baby-book-btn baby-book-btn--primary"
          onClick={() => onOpenStories(reminderMonth)}
        >
          {reminder.monthTurn ? `Write month ${reminder.monthTurn}'s story` : 'Open Stories'}
        </button>
      </div>

      <BookAlbumHero currentMonth={currentMonth} onOpenBook={() => onNavigateTab('book')} />

      <div className="baby-book-home__jobs">
        <h2 className="baby-book-section-title">What you can do here</h2>
        <p className="baby-book-section-sub">Four jobs in this book. Tap one to open it.</p>
        <div
          ref={jobsRef}
          className={`baby-book-carousel${phone ? ' baby-book-carousel--pager' : ''}`}
          onScroll={phone ? onJobsScroll : undefined}
        >
          {JOB_CARDS.map((item) => (
            <button
              key={item.title}
              type="button"
              className="baby-book-carousel__item baby-book-glass"
              onClick={() => openJob(item.tab)}
            >
              <span className={`baby-book-tile baby-book-tile--${item.tone}`} aria-hidden="true">
                <Icon name={item.icon} size={22} />
              </span>
              <p className="baby-book-idea-card__title">{item.title}</p>
              <p className="baby-book-idea-card__desc">{item.desc}</p>
              <p className="baby-book-carousel__opens">{item.opens}</p>
            </button>
          ))}
        </div>
        {phone && (
          <div className="baby-book-pager-dots" role="tablist" aria-label="Book jobs">
            {JOB_CARDS.map((item, index) => (
              <button
                key={item.title}
                type="button"
                className={`baby-book-pager-dots__btn${index === jobIndex ? ' baby-book-pager-dots__btn--active' : ''}`}
                aria-label={item.title}
                aria-current={index === jobIndex ? 'true' : undefined}
                onClick={() => scrollToJob(index)}
              />
            ))}
          </div>
        )}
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
