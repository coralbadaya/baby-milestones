import Icon from '../Icon';

const AVATAR_TONES = ['rose', 'sky', 'gold'];

function FamilyCirclePanel({ people = [], blessings = [], onInvite }) {
  const sample = blessings.find((item) => item.transcript || item.note);
  const displayName = sample?.voice_profiles?.display_name || 'Family';
  const quote = sample?.transcript || sample?.note;

  return (
    <div className="baby-book-glass baby-book-family-circle">
      <div className="baby-book-family-circle__avatars">
        {people.map((person, index) => (
          <span
            key={person.id}
            className={`baby-book-family-circle__avatar baby-book-tile--${AVATAR_TONES[index % AVATAR_TONES.length]}`}
            title={person.name}
          >
            {person.name.slice(0, 1)}
          </span>
        ))}
        <button
          type="button"
          className="baby-book-family-circle__avatar baby-book-family-circle__avatar--add"
          onClick={onInvite}
          aria-label="Invite someone"
        >
          +
        </button>
      </div>
      <div className="baby-book-family-circle__meta">
        <strong>
          {people.length === 0
            ? 'No one in the circle yet'
            : `${people.length} in your circle`}
        </strong>
        <p>Grandparents watch the album grow and leave voice blessings.</p>
      </div>
      {quote && (
        <div className="baby-book-family-circle__blessing">
          <span className="baby-book-family-circle__play" aria-hidden="true">
            <Icon name="play" size={18} weight="fill" />
          </span>
          <div>
            <strong>A blessing from {displayName}</strong>
            <p className="baby-book-family-circle__quote">&ldquo;{quote}&rdquo;</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default FamilyCirclePanel;
