import { babyFirstName } from '../../../utils/babyName';
import { ALBUM_NAME } from '../../../constants/brand';
import { ROUTES } from '../../../routes';
import BookLink from '../BookLink';
import ProgressDots from './ProgressDots';

/** The baby's first name, or nothing until there is one. */
function firstName(babyName) {
  const first = babyFirstName(babyName);
  return first && first !== 'Your little one' && first !== 'Your baby' ? first : '';
}

/**
 * The top of the book's home: the book itself, drawn as a hardcover with the
 * baby's name on it, beside the page's one heading and how much of the year
 * is in it. The book is the way into the Flipbook.
 *
 * `picture` is one of the parent's own photos. A sample never goes on the
 * cover: the cover says whose book it is.
 */
function BookCoverCard({ babyName, states = [], picture = null, showFlip = true, plusTag = false }) {
  const name = firstName(babyName);

  return (
    <header className="book-home-cover">
      <BookLink
        to={ROUTES.babyBookTab('book')}
        fromHome
        className={`book-hardcover${picture ? ' book-hardcover--photo' : ''}`}
        aria-label="Flip through the album"
      >
        {picture && <img src={picture.src} alt="" decoding="async" />}
        <span className="book-hardcover__spine" aria-hidden="true" />
        <span className="book-hardcover__title" aria-hidden="true">
          <span className="book-hardcover__name">{name || 'Our baby'}</span>
          <span className="book-hardcover__year">First year</span>
        </span>
      </BookLink>

      <div className="book-home-cover__copy">
        <p className="book-home-cover__eyebrow">{ALBUM_NAME}</p>
        <h1 className="book-home-cover__title" tabIndex={-1}>
          {name ? `${name}’s first year` : 'Your baby’s first year'}
        </h1>
        <ProgressDots states={states} />
        {showFlip && (
          <BookLink to={ROUTES.babyBookTab('book')} fromHome className="baby-book-btn book-home-cover__flip">
            Flip through
            {plusTag && <span className="baby-book-plus-tag">Plus</span>}
          </BookLink>
        )}
      </div>
    </header>
  );
}

export default BookCoverCard;
