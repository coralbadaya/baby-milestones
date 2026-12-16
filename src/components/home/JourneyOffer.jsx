import Icon from '../Icon';
import { useJourney } from '../../journey/useJourney';
import { interact } from '../../utils/haptics';

/**
 * Under the ball of yarn at the foot of Today: the thread offers to lead on
 * into the Album. Nothing moves until the visitor says so (a tap, Enter, or
 * →). Once they have walked it, a quiet link offers it again.
 */
function JourneyOffer() {
  const journey = useJourney();
  if (!journey || journey.walking) return null;

  const start = () => {
    interact('tap', 'light');
    journey.start();
  };

  if (journey.status === 'done') {
    return (
      <button type="button" className="td-offer td-offer--again" onClick={start}>
        Walk the thread again
      </button>
    );
  }

  return (
    <div className="td-offer">
      <button
        type="button"
        className="td-offer__go"
        onClick={start}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            start();
          }
        }}
      >
        <span className="td-offer__words">
          <span className="td-offer__lead">{journey.status === 'left' ? 'Pick up the thread' : 'Follow the thread'}</span>
          <span className="td-offer__where">Into the Album, with a story read aloud</span>
        </span>
        <Icon name="arrow-right" size={20} weight="bold" />
      </button>
      <p className="td-offer__hint">7 short stops · use ← → or the buttons</p>
    </div>
  );
}

export default JourneyOffer;
