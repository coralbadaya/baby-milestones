import Icon from '../Icon';
import { JOURNEY_MONTH_IMAGES, journeyStillSmall } from '../../data/journeyMonthImages';
import { useScrollScene } from '../../hooks/useScrollScene';
import { clamp } from '../../utils/scrollScenes';

function Snap({ month, line }) {
  return (
    <span className="td-book__snap">
      <img src={journeyStillSmall(month, 320)} alt="" loading="lazy" decoding="async" width="320" height="240" />
      <em>{line}</em>
    </span>
  );
}

/**
 * The album on Today: a small book that opens as its card scrolls into view,
 * showing the project's own month pictures. Decoration only: the words and
 * the link live in BookPortal.
 */
function OpeningBook() {
  const ref = useScrollScene((progress, rect, viewport, element) => {
    element.style.setProperty('--open', clamp((progress - 0.14) / 0.24).toFixed(3));
  });
  const has = (month) => Boolean(JOURNEY_MONTH_IMAGES[month]);
  if (![2, 6, 9, 12].every(has)) return null;

  return (
    <div ref={ref} className="td-book" aria-hidden="true">
      <div className="td-book__body">
        <span className="td-book__back" />
        <span className="td-book__right"><Snap month={12} line="Month 12. Cake, mostly on the hands." /></span>
        <span className="td-book__leaf td-book__leaf--page">
          <span className="td-book__face td-book__face--page"><Snap month={6} line="Month 6. First spoon." /></span>
          <span className="td-book__face td-book__face--back"><Snap month={9} line="Month 9. Up on two feet." /></span>
        </span>
        <span className="td-book__leaf td-book__leaf--cover">
          <span className="td-book__face td-book__face--cover">
            <Icon name="star" size={30} weight="fill" />
            <em>The first<br />year</em>
          </span>
          <span className="td-book__face td-book__face--back"><Snap month={2} line="Month 2. The first real smile." /></span>
        </span>
      </div>
    </div>
  );
}

export default OpeningBook;
