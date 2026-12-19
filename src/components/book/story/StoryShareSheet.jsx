import { useEffect, useRef, useState } from 'react';
import { trackEvent } from '../../../utils/analytics';
import { ROUTES } from '../../../routes';
import { SITE_URL } from '../../../constants/brand';
import { storyAudioFile } from '../../../utils/storyAudio';
import {
  printHtml,
  saveBlob,
  shareOrSave,
  storyCardImage,
  storyFileName,
  storyPlainText,
  storyPrintHtml,
} from '../../../utils/storyExport';
import { storyVoicePhrase } from '../../../utils/storyVoicePref';
import Icon from '../../Icon';
import BookSheet from '../BookSheet';

/**
 * Ways to take a story out of the app: a picture to send, a page to print
 * or save as a PDF, the sound of it being read, the words to paste, and,
 * for a story saved to the account, a link anyone can open.
 *
 * `story` is the story in the language being read; `saved` is the account's
 * own row when there is one (a link needs it).
 */
function StoryShareSheet({
  story,
  saved = null,
  month,
  babyName,
  photoUrl = '',
  language = 'en',
  voice,
  voiceLabel = 'Warm',
  signedOut = false,
  onClose,
}) {
  const [picture, setPicture] = useState(null);
  const [pictureFailed, setPictureFailed] = useState(false);
  const [busy, setBusy] = useState(null);
  const [said, setSaid] = useState(null);
  const pictureUrl = useRef('');

  const input = { story, month, babyName };
  const texts = (story?.pages || []).map((page) => page?.text).filter(Boolean);

  // The picture is made as the sheet opens, so the parent sees what they will send.
  useEffect(() => {
    let alive = true;
    storyCardImage({ story, month, babyName, photoUrl })
      .then((blob) => {
        if (!alive) return;
        pictureUrl.current = URL.createObjectURL(blob);
        setPicture({ blob, url: pictureUrl.current });
      })
      .catch(() => { if (alive) setPictureFailed(true); });
    return () => {
      alive = false;
      if (pictureUrl.current) URL.revokeObjectURL(pictureUrl.current);
    };
    // Made once for the story the sheet was opened on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const note = (text, tone = 'ok') => setSaid({ text, tone });

  const sendPicture = async () => {
    if (!picture) return;
    trackEvent('story_export', { kind: 'picture', month });
    const how = await shareOrSave(picture.blob, storyFileName(input, 'png'), { title: story.title });
    if (how === 'saved') note('Picture saved to your downloads.');
  };

  const print = async () => {
    trackEvent('story_export', { kind: 'print', month });
    setBusy('print');
    await printHtml(storyPrintHtml({ story, month, babyName, photoUrl, language }));
    setBusy(null);
  };

  const sound = async () => {
    trackEvent('story_export', { kind: 'sound', month });
    setBusy('sound');
    setSaid(null);
    try {
      const blob = await storyAudioFile({
        texts,
        voice,
        language,
        onProgress: (done, total) => note(`Recording page ${done} of ${total}…`, 'wait'),
      });
      // A storyteller's reading is a WAV file; a parent's own voice is an MP3.
      const how = await shareOrSave(blob, storyFileName(input, blob.type === 'audio/wav' ? 'wav' : 'mp3'), { title: story.title });
      note(how === 'saved' ? 'Sound saved to your downloads.' : 'Done.');
    } catch (error) {
      note(
        error?.code === 'signed_out'
          ? 'Sign in to save the sound: the storyteller reads for members.'
          : error?.code === 'offline'
            ? 'You seem to be offline. Try again when you are back.'
            : error?.code === 'daily_limit'
              ? 'The storyteller has read as much as it can for today. The sound can be saved tomorrow.'
            : 'The sound could not be made just now. Please try again later.',
        'bad',
      );
    } finally {
      setBusy(null);
    }
  };

  const copy = async () => {
    trackEvent('story_export', { kind: 'words', month });
    try {
      await navigator.clipboard.writeText(storyPlainText(input));
      note('The words are copied. Paste them anywhere.');
    } catch {
      note('Copying is blocked in this browser.', 'bad');
    }
  };

  const link = async () => {
    trackEvent('share_story', { story_id: saved.id });
    const url = `${SITE_URL}${ROUTES.storyPreview(saved.preview_token || saved.id)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: story.title, text: `${story.title}, a story from our album`, url });
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      note('Link copied. Anyone with it can read this story.');
    } catch {
      note('Copying is blocked in this browser.', 'bad');
    }
  };

  const row = ({ icon, tone, title, sub, onClick, disabled = false, wait = false }) => (
    <li>
      <button type="button" className="story-use" onClick={onClick} disabled={disabled || wait}>
        <span className={`baby-book-tile baby-book-tile--${tone}`} aria-hidden="true"><Icon name={icon} size={18} /></span>
        <span className="story-use__copy">
          <strong>{title}</strong>
          <span>{sub}</span>
        </span>
        {wait ? <span className="voice-own__spinner" aria-hidden="true" /> : <Icon name="caret-right" size={16} className="story-use__go" />}
      </button>
    </li>
  );

  return (
    <BookSheet title="Keep and share" onClose={onClose} size="wide" className="share-sheet">
      <div className="share-sheet__preview">
        {picture ? (
          <img src={picture.url} alt={`A picture of the story “${story.title}”`} width="1080" height="1350" />
        ) : (
          <div className={`share-sheet__blank${pictureFailed ? '' : ' book-shimmer'}`} role="status">
            {pictureFailed ? 'The picture could not be made on this phone.' : <span className="sr-only">Making the picture…</span>}
          </div>
        )}
        <div className="share-sheet__send">
          <p className="share-sheet__lead">
            {photoUrl ? `The story with month ${month}’s photo, ready to send.` : 'The story as a picture, ready to send.'}
          </p>
          <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={sendPicture} disabled={!picture} data-autofocus>
            <Icon name="share-network" size={16} />
            Send the picture
          </button>
          <button
            type="button"
            className="baby-book-btn baby-book-btn--ghost"
            onClick={() => { saveBlob(picture.blob, storyFileName(input, 'png')); note('Picture saved to your downloads.'); }}
            disabled={!picture}
          >
            <Icon name="download" size={16} />
            Save it
          </button>
        </div>
      </div>

      {said && (
        <p className={said.tone === 'bad' ? 'baby-book-studio__error' : 'story-notice'} role={said.tone === 'bad' ? 'alert' : 'status'}>
          {said.text}
        </p>
      )}

      <ul className="story-uses">
        {row({
          icon: 'printer',
          tone: 'lilac',
          title: 'Print, or save as a PDF',
          sub: 'One page with the photo and every word',
          onClick: print,
          wait: busy === 'print',
        })}
        {row({
          icon: 'headphones',
          tone: 'sky',
          title: 'Save the sound',
          sub: signedOut
            ? 'Sign in and the storyteller’s reading is yours to keep'
            : `Read by ${storyVoicePhrase(voiceLabel)}, as a sound file`,
          onClick: sound,
          disabled: !texts.length,
          wait: busy === 'sound',
        })}
        {row({
          icon: 'copy-text',
          tone: 'coral',
          title: 'Copy the words',
          sub: 'To paste in a message, a note or a card',
          onClick: copy,
        })}
        {saved && row({
          icon: 'copy',
          tone: 'mint',
          title: 'Share a link',
          sub: 'Anyone with the link can read this story',
          onClick: link,
        })}
      </ul>
    </BookSheet>
  );
}

export default StoryShareSheet;
