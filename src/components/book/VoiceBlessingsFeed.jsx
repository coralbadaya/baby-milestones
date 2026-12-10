import Carousel from '../Carousel';

const LANGUAGE_NAMES = { hi: 'Hindi', en: 'English', ta: 'Tamil', te: 'Telugu', bn: 'Bengali', es: 'Spanish' };
const TONES = ['rose', 'sky', 'gold', 'mint', 'lilac'];

/**
 * The voice messages family have left, one to a card, newest first as stored.
 * More than one is a row to swipe. Nothing is shown when there are none.
 */
function VoiceBlessingsFeed({ blessings }) {
  if (!blessings?.length) return null;

  const card = (blessing, index) => {
    const name = blessing.voice_profiles?.display_name || 'Family';
    const language = blessing.language ? (LANGUAGE_NAMES[blessing.language] || blessing.language) : '';
    return (
      <figure key={blessing.id} className="family-message">
        <blockquote className="family-message__text">
          {blessing.transcript || blessing.note || 'A voice message, recorded.'}
        </blockquote>
        <figcaption className="family-message__from">
          <span className={`family-avatar family-avatar--small baby-book-tile--${TONES[index % TONES.length]}`} aria-hidden="true">
            {name.slice(0, 1).toUpperCase()}
          </span>
          <span>
            <strong>{name}</strong>
            {language && <span className="family-message__language">in {language}</span>}
          </span>
        </figcaption>
      </figure>
    );
  };

  if (blessings.length === 1) return <div className="family-messages">{card(blessings[0], 0)}</div>;

  return (
    <Carousel label="Voice messages" slideName="Message" count="dots" className="family-messages">
      {blessings.map(card)}
    </Carousel>
  );
}

export default VoiceBlessingsFeed;
