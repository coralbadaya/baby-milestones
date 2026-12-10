const LANGUAGE_NAMES = { hi: 'Hindi', en: 'English', ta: 'Tamil', te: 'Telugu', bn: 'Bengali', es: 'Spanish' };

/** The voice messages family have left, newest first as stored. Nothing is shown when there are none. */
function VoiceBlessingsFeed({ blessings }) {
  if (!blessings?.length) return null;

  return (
    <ul className="baby-book-messages">
      {blessings.map((b) => {
        const language = b.language ? (LANGUAGE_NAMES[b.language] || b.language) : '';
        return (
          <li key={b.id} className="baby-book-blessing">
            <p className="baby-book-blessing__from">
              {b.voice_profiles?.display_name || 'Family'}
              {language ? ` · in ${language}` : ''}
            </p>
            <p className="baby-book-blessing__text">
              {b.transcript || b.note || 'A voice message, recorded.'}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export default VoiceBlessingsFeed;
