import Icon from '../Icon';
import VoiceBlessingsFeed from './VoiceBlessingsFeed';

const AVATAR_TONES = ['rose', 'sky', 'gold', 'mint', 'lilac'];

/**
 * The family circle and what they have said, in one card: who is in it, the
 * way to invite someone, and their voice messages. `main` says whether
 * inviting is the screen's main button.
 */
function FamilyCirclePanel({ people = [], blessings = [], onInvite, main = false }) {
  const empty = people.length === 0 && blessings.length === 0;

  return (
    <section className="baby-book-glass family-circle" aria-labelledby="family-circle-heading">
      <h2 id="family-circle-heading" className="book-story__heading">Voice messages</h2>

      {!empty && (
      <ul className="family-circle__people">
        {people.map((person, index) => (
          <li key={person.id} className="family-circle__person">
            <span className={`family-avatar baby-book-tile--${AVATAR_TONES[index % AVATAR_TONES.length]}`} aria-hidden="true">
              {person.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="family-circle__name">{person.name}</span>
          </li>
        ))}
        <li className="family-circle__person">
          {/* Once someone is in the circle, this is the way to invite the next person. */}
          <button type="button" className="family-circle__add" onClick={onInvite} aria-label="Invite someone">
            <span className="family-avatar family-avatar--add" aria-hidden="true">
              <Icon name="plus" size={20} weight="bold" />
            </span>
            <span className="family-circle__name" aria-hidden="true">Invite</span>
          </button>
        </li>
      </ul>
      )}

      {empty ? (
        <>
          <p className="family-circle__text">
            No one has left a message yet. Invite a grandparent or a friend, and they can record one in their own language.
          </p>
          <button
            type="button"
            className={`baby-book-btn${main ? ' baby-book-btn--primary' : ''} family-circle__invite`}
            onClick={onInvite}
          >
            Invite someone
          </button>
        </>
      ) : (
        <VoiceBlessingsFeed blessings={blessings} />
      )}
    </section>
  );
}

export default FamilyCirclePanel;
