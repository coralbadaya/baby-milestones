import { Link } from 'react-router-dom';
import Icon from './Icon';
import OpeningBook from './home/OpeningBook';
import Reveal from './home/Reveal';
import { ROUTES } from '../routes';
import { interact } from '../utils/haptics';

/** Where the stars sit: clear of the words, as [left %, top %, size, delay s]. */
const STARS = [[84, 7, 12, 0], [93, 26, 8, 0.8], [88, 50, 14, 1.6], [7, 54, 9, 2.2], [72, 44, 7, 1.1], [16, 86, 10, 0.4]];

/**
 * The baby book on Today: the page's one plum card, with the book's serif
 * "story voice" for the title and a small book that opens as it scrolls in.
 */
function BookPortal() {
  const onTap = () => interact('tap', 'light');

  return (
    <section className="td-wrap" aria-labelledby="td-portal-title">
      <Reveal className="td-portal">
        <div className="td-portal__stars" aria-hidden="true">
          {STARS.map(([left, top, size, delay]) => (
            <span key={`${left}-${top}`} style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${delay}s` }}>
              <Icon name="sparkles" size={size} weight="fill" />
            </span>
          ))}
        </div>
        <div className="td-portal__copy">
          <p className="td-portal__eyebrow">Album</p>
          <h2 id="td-portal-title" className="td-portal__title">A year you can hold.</h2>
          <p className="td-portal__text">Stories and photos, month by month.</p>
          <Link to={ROUTES.babyBook} className="td-portal__btn" onClick={onTap}>
            Open the album
            <Icon name="arrow-right" size={18} weight="bold" />
          </Link>
        </div>
        <OpeningBook />
      </Reveal>
    </section>
  );
}

export default BookPortal;
