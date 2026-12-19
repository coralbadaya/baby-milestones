import Icon from '../Icon';
import VoiceBlessingsFeed from './VoiceBlessingsFeed';

const AVATAR_TONES = ['rose', 'sky', 'gold', 'mint', 'lilac'];

/** "Usha has the link to record one.", "Usha and Dada have the link…" */
function waitingLine(names) {
  if (names.length === 0) return 'Invite someone, and they can record one in their own language.';
  const who = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `${who} ${names.length === 1 ? 'has' : 'have'} the link to record one. Their message shows here once it arrives.`;
}

/**
 * The family circle and what they have said, in one card: who is in it, the
 * way to invite someone, and their voice messages. `main` says whether
 * inviting is the screen's main button.
 */
function FamilyCirclePanel({ people = [], messages = [], onInvite, onReview, main = false }) {
  const empty = people.length === 0 && messages.length === 0;
  const waiting = people.filter((person) => person.waiting).map((person) => person.name);

  return (
    <section className="baby-book-glass family-circle" aria-labelledby="family-circle-heading">
      <h2 id="family-circle-heading" className="book-story__heading">Voice messages</h2>

      {!empty && (
      <ul className="family-circle__people">
        {people.map((person, index) => (
          <li key={person.id} className={`family-circle__person${person.waiting ? ' family-circle__person--waiting' : ''}`}>
            <span className={`family-avatar baby-book-tile--${AVATAR_TONES[index % AVATAR_TONES.length]}`} aria-hidden="true">
              {person.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="family-circle__name">{person.name}</span>
            {person.waiting && <span className="family-circle__status">Invited</span>}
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
      ) : messages.length === 0 ? (
        <p className="family-circle__text">
          No messages yet. {waitingLine(waiting)}
        </p>
      ) : (
        <VoiceBlessingsFeed messages={messages} onReview={onReview} />
      )}
    </section>
  );
}

export default FamilyCirclePanel;
