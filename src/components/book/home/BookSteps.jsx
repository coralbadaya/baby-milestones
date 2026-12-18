import { ROUTES } from '../../../routes';
import Icon from '../../Icon';
import BookLink from '../BookLink';

/**
 * How the book comes together, in three steps, each with how far along it
 * is: photos make the pictures of each month's page, each month's story can
 * be made the parent's own, and Lullabook turns the year into a printed book.
 * The first step not yet begun is the one lit up.
 */
function BookSteps({ states = [], month, onPrint }) {
  const withPhotos = states.filter((state) => state.photoCount > 0).length;
  const withStory = states.filter((state) => state.hasStory).length;
  const monthTo = ROUTES.babyBookStories(month);
  const active = withPhotos === 0 ? 1 : withStory === 0 ? 2 : 3;

  const steps = [
    {
      n: 1,
      icon: 'camera',
      tone: 'coral',
      title: 'Add photos',
      text: 'Your photos become the pictures on each month’s page.',
      progress: `${withPhotos} of 12 months`,
      to: monthTo,
    },
    {
      n: 2,
      icon: 'pencil',
      tone: 'lilac',
      title: 'Make each story yours',
      text: 'Every month already has a story. Edit it, or have one written from your photos.',
      progress: `${withStory} of 12 in your words`,
      to: monthTo,
    },
    {
      n: 3,
      icon: 'printer',
      tone: 'gold',
      title: 'Print it in the album studio',
      text: 'Send the year to our album studio to design and print it.',
      progress: 'Any time',
      onClick: onPrint,
    },
  ];

  return (
    <ol className="book-steps" aria-label="How your album comes together" data-no-swipe>
      {steps.map((step) => {
        const body = (
          <>
            <span className="book-steps__top">
              <span className={`baby-book-tile baby-book-tile--${step.tone}`} aria-hidden="true">
                <Icon name={step.icon} size={20} />
              </span>
              <span className="book-steps__n" aria-hidden="true">{step.n}</span>
            </span>
            <span className="book-steps__title">{step.title}</span>
            <span className="book-steps__text">{step.text}</span>
            <span className="book-steps__progress">{step.progress}</span>
          </>
        );
        return (
          <li key={step.n} className={`book-steps__item${step.n === active ? ' book-steps__item--on' : ''}`}>
            {step.to ? (
              <BookLink to={step.to} fromHome className="book-steps__card baby-book-glass">
                {body}
              </BookLink>
            ) : (
              <button type="button" className="book-steps__card baby-book-glass" onClick={step.onClick}>
                {body}
              </button>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default BookSteps;
