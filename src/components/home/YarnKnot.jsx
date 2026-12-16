import YarnBall from '../yarn/YarnBall';

/**
 * The ball of yarn the thread ends in: real-looking wool (`YarnBall`). When the
 * Album journey starts it rolls away to the right, taking the thread with it.
 */
function YarnKnot() {
  return (
    <span className="td-knot" data-trail-end aria-hidden="true">
      <YarnBall tone="coral" />
    </span>
  );
}

export default YarnKnot;
