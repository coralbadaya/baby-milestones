import { Link } from 'react-router-dom';
import Icon from './Icon';
import { ROUTES } from '../routes';
import { interact } from '../utils/haptics';

/**
 * The baby book on Today: the page's one plum card, with the book's pink
 * cover and its serif "story voice" for the title.
 */
function BookPortal() {
  const onTap = () => interact('tap', 'light');

  return (
    <section className="td-wrap" aria-labelledby="td-portal-title">
      <div className="td-portal">
        <div className="td-portal__copy">
          <p className="td-portal__eyebrow">Album</p>
          <h2 id="td-portal-title" className="td-portal__title">A year you can hold.</h2>
          <p className="td-portal__text">Stories and photos, month by month.</p>
          <Link to={ROUTES.babyBook} className="td-portal__btn" onClick={onTap}>
            Open the album
            <Icon name="arrow-right" size={18} weight="bold" />
          </Link>
        </div>
        <div className="td-portal__book" aria-hidden="true">
          <span className="td-portal__page" />
          <span className="td-portal__cover">
            <Icon name="star" size={30} weight="fill" />
          </span>
        </div>
      </div>
    </section>
  );
}

export default BookPortal;
