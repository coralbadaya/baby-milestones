import { useEffect, useRef, useState } from 'react';
import Carousel from '../Carousel';
import Icon from '../Icon';
import { supabase } from '../../utils/supabaseClient';
import { duckJourneyMusic } from '../../utils/journeyMusic';

const LANGUAGE_NAMES = { hi: 'Hindi', en: 'English', ta: 'Tamil', te: 'Telugu', bn: 'Bengali', es: 'Spanish' };
const TONES = ['rose', 'sky', 'gold', 'mint', 'lilac'];

/** What the card says under a recording, by where it stands. */
function stateLine(message) {
  if (message.text) return message.text;
  if (message.state === 'new') return `New. Listen, then approve it, and your baby’s stories can be read in ${message.name}’s voice.`;
  if (message.state === 'approved') return `Approved. Make the voice, and stories can be read in ${message.name}’s voice.`;
  if (message.state === 'reads') return `${message.name}’s voice reads your baby’s stories. Pick it under “Who reads it aloud”.`;
  return 'A voice message, recorded.';
}

/** One message: who sent it, a play button, and what happens next. */
function MessageCard({ message, tone, onReview }) {
  const [url, setUrl] = useState('');
  const [problem, setProblem] = useState(null);
  const [opening, setOpening] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => () => duckJourneyMusic(false), []);

  const play = async () => {
    if (url) {
      audioRef.current?.play().catch(() => {});
      return;
    }
    setProblem(null);
    setOpening(true);
    const { data, error } = await supabase.storage.from('voice-notes').createSignedUrl(message.storagePath, 60 * 60);
    setOpening(false);
    if (error || !data?.signedUrl) {
      setProblem('This recording could not be opened. Please try again.');
      return;
    }
    setUrl(data.signedUrl);
  };

  const language = message.language ? (LANGUAGE_NAMES[message.language] || message.language) : '';
  const action = message.state === 'new' ? 'Approve' : message.state === 'approved' ? 'Make the voice' : null;

  return (
    <figure className="family-message">
      <figcaption className="family-message__from">
        <span className={`family-avatar family-avatar--small baby-book-tile--${tone}`} aria-hidden="true">
          {message.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="family-message__who">
          <strong>{message.name}</strong>
          {language && <span className="family-message__language">in {language}</span>}
        </span>
        {message.state === 'new' && <span className="family-message__badge">New</span>}
      </figcaption>

      {message.storagePath && (
        url ? (
          <audio
            ref={audioRef}
            className="family-message__audio"
            controls
            autoPlay
            src={url}
            aria-label={`${message.name}’s voice message`}
            onPlay={() => duckJourneyMusic(true)}
            onPause={() => duckJourneyMusic(false)}
            onEnded={() => duckJourneyMusic(false)}
          />
        ) : (
          <button type="button" className="baby-book-btn family-message__play" onClick={play} disabled={opening}>
            <Icon name="play" size={18} weight="fill" />
            {opening ? 'Opening…' : `Play ${message.name}’s message`}
          </button>
        )
      )}
      {problem && <p className="baby-book-studio__error" role="alert">{problem}</p>}

      <p className={message.text ? 'family-message__text' : 'family-message__note'}>{stateLine(message)}</p>

      {action && onReview && (
        <button type="button" className="baby-book-btn baby-book-btn--primary family-message__act" onClick={onReview}>
          {action}
        </button>
      )}
    </figure>
  );
}

/**
 * The voice messages family have sent, one to a card, newest first. More
 * than one is a row to swipe. Nothing is shown when there are none.
 * `onReview` opens the place where a new recording is approved.
 */
function VoiceBlessingsFeed({ messages, onReview }) {
  if (!messages?.length) return null;

  const card = (message, index) => (
    <MessageCard key={message.id} message={message} tone={TONES[index % TONES.length]} onReview={onReview} />
  );

  if (messages.length === 1) return <div className="family-messages">{card(messages[0], 0)}</div>;

  return (
    <Carousel label="Voice messages" slideName="Message" count="dots" className="family-messages">
      {messages.map(card)}
    </Carousel>
  );
}

export default VoiceBlessingsFeed;
