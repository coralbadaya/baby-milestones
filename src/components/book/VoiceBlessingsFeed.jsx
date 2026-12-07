function VoiceBlessingsFeed({ blessings, onInvite }) {
  if (!blessings?.length) {
    return (
      <div className="baby-book-family__blessings-empty">
        <p className="baby-book-section-sub">
          No voice messages yet. Invite someone to leave one in their language.
        </p>
        {onInvite && (
          <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={onInvite}>
            Invite someone
          </button>
        )}
      </div>
    );
  }

  return (
    <div>
      {blessings.map((b) => (
        <article key={b.id} className="baby-book-blessing baby-book-glass">
          <p className="baby-book-blessing__from">
            {b.voice_profiles?.display_name || 'Family'}
            {b.language === 'hi' ? ' · Hindi blessing' : b.language ? ` · ${b.language}` : ''}
          </p>
          <p className="baby-book-blessing__text">
            {b.transcript || 'Voice blessing recorded — tap to play when connected.'}
          </p>
        </article>
      ))}
    </div>
  );
}

export default VoiceBlessingsFeed;
