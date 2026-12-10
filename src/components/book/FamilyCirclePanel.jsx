import VoiceBlessingsFeed from './VoiceBlessingsFeed';

const AVATAR_TONES = ['rose', 'sky', 'gold'];

/**
 * The family circle and what they have said, in one card: who is in it, their
 * voice messages, and the one button that invites someone.
 */
function FamilyCirclePanel({ people = [], blessings = [], onInvite, inviteOpen = false }) {
  const empty = people.length === 0 && blessings.length === 0;

  return (
    <section className="baby-book-glass baby-book-family-circle" aria-labelledby="family-circle-heading">
      <h2 id="family-circle-heading" className="baby-book-studio__section-title">Voice messages</h2>

      {empty ? (
        <p className="baby-book-section-sub baby-book-studio__section-sub">
          No one has left a message yet. Invite a grandparent or a friend, and they can record one in their own language.
        </p>
      ) : (
        <>
          <div className="baby-book-family-circle__people">
            <div className="baby-book-family-circle__avatars" aria-hidden="true">
              {people.map((person, index) => (
                <span
                  key={person.id}
                  className={`baby-book-family-circle__avatar baby-book-tile--${AVATAR_TONES[index % AVATAR_TONES.length]}`}
                >
                  {person.name.slice(0, 1)}
                </span>
              ))}
            </div>
            <p className="baby-book-family-circle__count">
              {people.length === 1
                ? `${people[0].name} is in your circle`
                : `${people.length} people in your circle`}
            </p>
          </div>
          <VoiceBlessingsFeed blessings={blessings} />
        </>
      )}

      {!inviteOpen && (
        <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={onInvite}>
          {empty ? 'Invite someone' : 'Invite someone else'}
        </button>
      )}
    </section>
  );
}

export default FamilyCirclePanel;
