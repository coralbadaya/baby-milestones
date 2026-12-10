import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../routes';
import { setMorphMonth, startRouteTransition } from '../../utils/viewTransition';
import Icon from '../Icon';

const plainClick = (event) => (
  !event.defaultPrevented && event.button === 0
  && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
);

/** Mark the one month picture on screen that grows into (or out of) a month's cover. */
function tagMorph(month) {
  setMorphMonth(month);
  document.querySelectorAll('[data-month-picture]').forEach((el) => {
    el.style.viewTransitionName = Number(el.dataset.monthPicture) === month ? 'book-month' : '';
  });
}

/**
 * A link between screens of the baby book. It is a real link (open in a new
 * tab, copy the address), and a plain tap moves with a transition.
 *
 * `fromHome` remembers that Home is one step back, so the back link can
 * return there instead of adding another step. `morphMonth` names the month
 * whose picture grows into its cover.
 */
function BookLink({ to, replace = false, fromHome = false, morphMonth, onClick, children, ...rest }) {
  const navigate = useNavigate();
  const location = useLocation();
  // Month to month keeps what the first step in remembered.
  const state = fromHome ? { fromBookHome: true } : (replace ? location.state : undefined);

  const go = (event) => {
    onClick?.(event);
    if (!plainClick(event)) return;
    event.preventDefault();
    if (morphMonth != null) tagMorph(morphMonth);
    startRouteTransition(() => navigate(to, { replace, state }));
  };

  return <Link to={to} replace={replace} state={state} onClick={go} {...rest}>{children}</Link>;
}

/**
 * "‹ Baby book". When Home is the step before, it goes back to it, so the
 * phone's Back button does not loop into the screen just left. Reached any
 * other way (a shared link, a reminder), Home takes this screen's place.
 */
export function BookBackLink({ month = null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const cameFromHome = Boolean(location.state?.fromBookHome);

  const go = (event) => {
    if (!plainClick(event)) return;
    event.preventDefault();
    setMorphMonth(month);
    startRouteTransition(() => {
      if (cameFromHome) navigate(-1);
      else navigate(ROUTES.babyBook, { replace: true });
    });
  };

  return (
    <Link to={ROUTES.babyBook} className="baby-book-shell__back" onClick={go}>
      <Icon name="caret-left" size={18} weight="bold" />
      Baby book
    </Link>
  );
}

export default BookLink;
