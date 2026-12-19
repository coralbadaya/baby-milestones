import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '../../../routes';
import { STORY_VOICES } from '../../../utils/storyPrompt';
import { fallbackNotice, pageAudio } from '../../../utils/storyAudio';
import { beginRecording, onRecordingChange } from '../../../utils/recordingHold';
import Icon from '../../Icon';
import BookSheet from '../BookSheet';

const MIN_SECONDS = 25;
const MAX_SECONDS = 60;
const RECORD_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];

/** Something gentle to read aloud, long enough to make a good voice. */
const SCRIPT = 'Once upon a time, in a house not far from here, there lived a very small person with very big plans. Every morning the sun came in through the window to say hello, and every evening the moon came to say goodnight. In between there was milk, and there were songs, and somebody always close by. And when the day was done, a quiet voice would say: I am here, little one. Sleep now. I will be here when you wake.';

const clock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * Record a voice sample: a passage to read, a timer, a level meter. Hands
 * back the recording when it is long enough to make a voice from.
 */
function VoiceRecorder({ busy, onDone, onCancel }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [consent, setConsent] = useState(false);
  const [problem, setProblem] = useState(null);
  const [levels, setLevels] = useState(() => Array(20).fill(4));
  const rec = useRef({ recorder: null, stream: null, audioCtx: null, chunks: [], timer: 0, frame: 0, seconds: 0, keep: false, unhold: null });

  const release = useCallback(() => {
    const r = rec.current;
    clearInterval(r.timer);
    cancelAnimationFrame(r.frame);
    r.stream?.getTracks().forEach((track) => track.stop());
    r.audioCtx?.close().catch(() => {});
    r.unhold?.();
    r.unhold = null;
    r.stream = null;
    r.audioCtx = null;
  }, []);

  const stop = useCallback((keep) => {
    const r = rec.current;
    r.keep = keep;
    if (r.recorder?.state === 'recording') r.recorder.stop();
    else release();
    setRecording(false);
  }, [release]);

  useEffect(() => () => {
    rec.current.keep = false;
    if (rec.current.recorder?.state === 'recording') rec.current.recorder.stop();
    release();
  }, [release]);

  const start = async () => {
    setProblem(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setProblem('This browser cannot record. Try Chrome or Safari on your phone.');
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setProblem('The microphone is blocked. Allow it for this site in your browser’s settings, then try again.');
      return;
    }
    const r = rec.current;
    r.stream = stream;
    // The app's own sounds stop until this recording ends.
    r.unhold = beginRecording();
    r.chunks = [];
    r.seconds = 0;
    r.keep = false;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      audioCtx.createMediaStreamSource(stream).connect(analyser);
      r.audioCtx = audioCtx;
      const data = new Uint8Array(analyser.frequencyBinCount);
      const draw = () => {
        analyser.getByteFrequencyData(data);
        setLevels(Array.from({ length: 20 }, (_, i) => Math.max(4, ((data[i] || 0) / 255) * 44)));
        r.frame = requestAnimationFrame(draw);
      };
      draw();
    } catch {
      /* no level meter: recording still works */
    }

    const mimeType = RECORD_TYPES.find((type) => MediaRecorder.isTypeSupported?.(type)) || '';
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    recorder.ondataavailable = (event) => { if (event.data.size > 0) r.chunks.push(event.data); };
    recorder.onstop = () => {
      const type = recorder.mimeType || mimeType || 'audio/webm';
      const blob = new Blob(r.chunks, { type });
      const length = r.seconds;
      release();
      if (r.keep && blob.size > 0) onDone(blob, length);
    };
    r.recorder = recorder;
    recorder.start();
    setSeconds(0);
    setRecording(true);
    r.timer = setInterval(() => {
      r.seconds += 1;
      setSeconds(r.seconds);
      if (r.seconds >= MAX_SECONDS) stop(true);
    }, 1000);
  };

  const enough = seconds >= MIN_SECONDS;

  return (
    <div className="voice-rec">
      <p className="voice-rec__lead">Read this aloud, the way you would at bedtime. About 40 seconds, somewhere quiet.</p>
      <blockquote className="voice-rec__script">{SCRIPT}</blockquote>

      <div className={`voice-rec__meter${recording ? ' is-live' : ''}`} aria-hidden="true">
        {levels.map((height, index) => <i key={index} style={{ height: `${recording ? height : 4}px` }} />)}
      </div>
      <p className="voice-rec__time" role="timer" aria-live="off">
        {clock(seconds)} <span>/ {clock(MAX_SECONDS)}</span>
      </p>

      {!recording && (
        <label className="voice-rec__consent">
          <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
          <span>
            This is my own voice, and I agree to a copy of it being made to read my child’s stories.
            It is used for nothing else, and I can delete it at any time.
          </span>
        </label>
      )}

      {problem && <p className="baby-book-studio__error" role="alert">{problem}</p>}
      {recording && !enough && (
        <p className="voice-rec__hint" role="status">Keep reading: {MIN_SECONDS - seconds} more seconds makes a good voice.</p>
      )}

      <div className="book-style__actions">
        {recording ? (
          <>
            <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={() => stop(false)}>Cancel</button>
            <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={() => stop(true)} disabled={!enough}>
              <Icon name="stop" size={16} weight="fill" />
              Done
            </button>
          </>
        ) : (
          <>
            <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={onCancel} disabled={busy}>Not now</button>
            <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={start} disabled={!consent || busy}>
              <Icon name="microphone" size={16} weight="fill" />
              Start recording
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Who reads the stories aloud: one of the storytellers, or the parent's own
 * voice, made once from a short recording. Each storyteller can be heard
 * before it is picked. Whatever happens to a recording is said in words.
 *
 * `voice` is the pick (`{ kind: 'studio', id }` or `{ kind: 'own', profileId }`);
 * `profile` is the parent's voice profile, if they have one; `familyVoices`
 * are the family members' voices the parent approved, ready to read.
 */
function StoryVoiceSheet({
  voice,
  onVoiceChange,
  sampleText,
  language = 'en',
  signedOut = false,
  isPlus = false,
  profile = null,
  familyVoices = [],
  onCreateProfile,
  onRecorded,
  onRetry,
  onClose,
}) {
  const location = useLocation();
  const back = { from: `${location.pathname}${location.search}` };
  const [recorderOpen, setRecorderOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState(null);
  const [hearing, setHearing] = useState(null);
  const [hearNote, setHearNote] = useState(null);
  const audioRef = useRef(null);

  useEffect(() => () => {
    audioRef.current?.pause();
    audioRef.current = null;
  }, []);

  // A voice being heard stops when recording starts.
  useEffect(() => onRecordingChange((on) => {
    if (!on) return;
    audioRef.current?.pause();
    audioRef.current = null;
    setHearing(null);
  }), []);

  const ready = Boolean(profile?.clone_provider_id) && profile.status !== 'revoked';
  const waiting = Boolean(profile?.sample_storage_path) && !ready;
  const ownPicked = voice?.kind === 'own' && ready && voice.profileId === profile.id;

  /** Hear a line of this story in a voice, before picking it. */
  const hear = async (candidate, key) => {
    audioRef.current?.pause();
    setHearNote(null);
    if (hearing === key) {
      setHearing(null);
      return;
    }
    // Made inside the tap, so the phone lets the sound start once it arrives.
    const audio = new Audio();
    audioRef.current = audio;
    setHearing(key);
    try {
      const blob = await pageAudio({ text: sampleText, voice: candidate, language });
      if (audioRef.current !== audio) return;
      const url = URL.createObjectURL(blob);
      audio.src = url;
      audio.onended = () => { URL.revokeObjectURL(url); setHearing((now) => (now === key ? null : now)); };
      await audio.play();
    } catch (error) {
      if (audioRef.current !== audio) return;
      setHearing(null);
      setHearNote(error?.code === 'signed_out'
        ? 'Sign in to hear the storytellers.'
        : fallbackNotice(error?.code, candidate).replace(' This is your phone’s own voice.', ''));
    }
  };

  const startOwn = async () => {
    setResult(null);
    if (!profile) {
      setWorking(true);
      try {
        await onCreateProfile();
      } catch {
        setResult({ ok: false, message: 'Your voice could not be set up. Please try again.' });
        setWorking(false);
        return;
      }
      setWorking(false);
    }
    setRecorderOpen(true);
  };

  const recorded = async (blob, seconds) => {
    setRecorderOpen(false);
    setWorking(true);
    setResult(null);
    const outcome = await onRecorded(blob, seconds);
    setWorking(false);
    setResult(outcome);
    if (outcome?.ok && outcome.profile?.id) onVoiceChange({ kind: 'own', profileId: outcome.profile.id });
  };

  const retry = async () => {
    setWorking(true);
    setResult(null);
    const outcome = await onRetry();
    setWorking(false);
    setResult(outcome);
    if (outcome?.ok && outcome.profile?.id) onVoiceChange({ kind: 'own', profileId: outcome.profile.id });
  };

  return (
    <BookSheet title="Who reads it aloud" onClose={onClose} size="wide" className="voice-sheet">
      <p className="book-sheet__text">Pick the voice for bedtime. It reads every story in your album.</p>

      <div className="voice-list" role="radiogroup" aria-label="Storyteller voice">
        {STORY_VOICES.map((item) => {
          const on = voice?.kind !== 'own' && voice?.id === item.id;
          const key = `st:${item.id}`;
          return (
            <div key={item.id} className={`voice-card${on ? ' voice-card--on' : ''}`}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                className="voice-card__pick"
                onClick={() => onVoiceChange({ kind: 'studio', id: item.id })}
              >
                <span className="voice-card__dot" aria-hidden="true" />
                <span className="voice-card__copy">
                  <strong>{item.label}</strong>
                  <span>{item.hint}</span>
                </span>
              </button>
              <button
                type="button"
                className="voice-card__hear"
                onClick={() => hear({ kind: 'studio', id: item.id }, key)}
                aria-label={hearing === key ? `Stop the ${item.label} voice` : `Hear the ${item.label} voice`}
              >
                <Icon name={hearing === key ? 'stop' : 'play'} size={16} weight="fill" />
              </button>
            </div>
          );
        })}
      </div>
      {hearNote && <p className="story-notice" role="status">{hearNote}</p>}

      {familyVoices.length > 0 && (
        <div className="voice-list voice-list--family" role="radiogroup" aria-label="Family voices">
          {familyVoices.map((item) => {
            const on = voice?.kind === 'own' && voice.profileId === item.id;
            const key = `own:${item.id}`;
            return (
              <div key={item.id} className={`voice-card${on ? ' voice-card--on' : ''}`}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className="voice-card__pick"
                  onClick={() => onVoiceChange({ kind: 'own', profileId: item.id })}
                >
                  <span className="voice-card__dot" aria-hidden="true" />
                  <span className="voice-card__copy">
                    <strong>{item.display_name}</strong>
                    <span>Family voice</span>
                  </span>
                </button>
                <button
                  type="button"
                  className="voice-card__hear"
                  onClick={() => hear({ kind: 'own', profileId: item.id }, key)}
                  aria-label={hearing === key ? `Stop ${item.display_name}’s voice` : `Hear ${item.display_name}’s voice`}
                >
                  <Icon name={hearing === key ? 'stop' : 'play'} size={16} weight="fill" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <section className="voice-own" aria-labelledby="voice-own-heading">
        <div className="voice-own__head">
          <span className="baby-book-tile baby-book-tile--coral" aria-hidden="true"><Icon name="microphone" size={20} /></span>
          <div>
            <h3 id="voice-own-heading" className="voice-own__title">
              Your own voice
              {!isPlus && <span className="baby-book-plus-tag">Plus</span>}
            </h3>
            <p className="voice-own__sub">
              {ready
                ? 'Ready. Stories can be read in your voice, even on nights you are away.'
                : 'Record once, about 40 seconds. Then every story can be read in your voice.'}
            </p>
          </div>
        </div>

        {signedOut ? (
          <Link to={ROUTES.login} state={back} replace className="baby-book-btn voice-own__cta">Sign in to record your voice</Link>
        ) : !isPlus ? (
          <Link to={ROUTES.premium} className="baby-book-btn voice-own__cta">See Plus</Link>
        ) : recorderOpen ? (
          <VoiceRecorder busy={working} onDone={recorded} onCancel={() => setRecorderOpen(false)} />
        ) : working ? (
          <p className="voice-own__working" role="status">
            <span className="voice-own__spinner" aria-hidden="true" />
            Making your voice. This takes about half a minute…
          </p>
        ) : (
          <>
            {result && (
              <p className={result.ok ? 'voice-own__ok' : 'baby-book-studio__error'} role={result.ok ? 'status' : 'alert'}>
                {result.message}
              </p>
            )}
            {!result && waiting && (
              <p className="story-notice" role="status">
                Your recording is saved, but your voice has not been made from it yet.
              </p>
            )}
            <div className="voice-own__actions">
              {ready && (
                <button
                  type="button"
                  className={`baby-book-btn${ownPicked ? ' baby-book-btn--primary' : ''}`}
                  aria-pressed={ownPicked}
                  onClick={() => onVoiceChange({ kind: 'own', profileId: profile.id })}
                >
                  {ownPicked ? 'Reading in your voice' : 'Read in my voice'}
                </button>
              )}
              {ready && (
                <button
                  type="button"
                  className="baby-book-btn baby-book-btn--ghost"
                  onClick={() => hear({ kind: 'own', profileId: profile.id }, 'own')}
                >
                  <Icon name={hearing === 'own' ? 'stop' : 'play'} size={16} weight="fill" />
                  {hearing === 'own' ? 'Stop' : 'Hear it'}
                </button>
              )}
              {waiting && (
                <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={retry}>Make my voice now</button>
              )}
              <button type="button" className={`baby-book-btn${ready || waiting ? ' baby-book-btn--ghost' : ' baby-book-btn--primary'}`} onClick={startOwn}>
                <Icon name="microphone" size={16} weight="fill" />
                {ready || waiting ? 'Record again' : 'Record my voice'}
              </button>
            </div>
          </>
        )}
      </section>
    </BookSheet>
  );
}

export default StoryVoiceSheet;
