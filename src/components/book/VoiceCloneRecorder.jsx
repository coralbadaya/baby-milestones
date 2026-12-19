import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '../Icon';
import { beginRecording } from '../../utils/recordingHold';

const MIN_SECONDS = 30;
const MAX_SECONDS = 60;
const RECORD_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
const BARS = 24;

const clock = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * The recorder on a family member's invite page: record, listen back, record
 * again or send. Up to a minute; at least 30 seconds, so a voice can be made
 * from it. `onSend(blob)` saves it and throws if it could not.
 */
function VoiceCloneRecorder({ onSend, disabled = false }) {
  const [phase, setPhase] = useState('idle'); // idle | recording | recorded | sending
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState(() => Array(BARS).fill(4));
  const [problem, setProblem] = useState(null);
  const [take, setTake] = useState(null); // { blob, url }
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
  }, [release]);

  useEffect(() => () => {
    rec.current.keep = false;
    if (rec.current.recorder?.state === 'recording') rec.current.recorder.stop();
    release();
  }, [release]);

  useEffect(() => () => {
    if (take?.url) URL.revokeObjectURL(take.url);
  }, [take]);

  const start = async () => {
    setProblem(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setProblem('This browser cannot record. Open the link in Chrome or Safari on your phone.');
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
    // The page's own sounds stop until this recording ends.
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
        setLevels(Array.from({ length: BARS }, (_, i) => Math.max(4, ((data[i] || 0) / 255) * 48)));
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
      // Phones differ in what they record (Safari makes MP4, not WebM).
      const blob = new Blob(r.chunks, { type: recorder.mimeType || mimeType || 'audio/webm' });
      release();
      setLevels(Array(BARS).fill(4));
      if (r.keep && blob.size > 0) {
        setTake({ blob, url: URL.createObjectURL(blob) });
        setPhase('recorded');
      } else {
        setPhase('idle');
      }
    };
    r.recorder = recorder;
    recorder.start();
    setTake(null);
    setSeconds(0);
    setPhase('recording');
    r.timer = setInterval(() => {
      r.seconds += 1;
      setSeconds(r.seconds);
      if (r.seconds >= MAX_SECONDS) stop(true);
    }, 1000);
  };

  const send = async () => {
    if (!take) return;
    setProblem(null);
    setPhase('sending');
    try {
      await onSend(take.blob);
    } catch {
      setProblem('Your recording could not be sent. Check your connection and press Send again.');
      setPhase('recorded');
    }
  };

  const enough = seconds >= MIN_SECONDS;
  const recording = phase === 'recording';

  return (
    <div className="baby-book-recorder baby-book-glass">
      <div className={`baby-book-waveform${recording ? ' is-live' : ''}`} aria-hidden="true">
        {levels.map((h, i) => (
          <div key={i} className="baby-book-waveform__bar" style={{ height: `${recording ? h : 4}px` }} />
        ))}
      </div>

      <p className="baby-book-recorder__timer" role="timer" aria-live="off">
        {clock(seconds)} / {clock(MAX_SECONDS)}
      </p>

      {recording && !enough && (
        <p className="baby-book-section-sub" role="status">
          Keep going: {MIN_SECONDS - seconds} more seconds.
        </p>
      )}

      {take && phase !== 'recording' && (
        <audio className="baby-book-recorder__playback" controls src={take.url} preload="metadata" aria-label="Listen to your recording" />
      )}

      {problem && <p className="baby-book-studio__error" role="alert">{problem}</p>}

      <div className="baby-book-recorder__actions">
        {phase === 'idle' && (
          <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={start} disabled={disabled}>
            <Icon name="microphone" size={16} weight="fill" />
            Start recording
          </button>
        )}
        {recording && (
          <>
            <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={() => stop(false)}>Cancel</button>
            <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={() => stop(true)} disabled={!enough}>
              <Icon name="stop" size={16} weight="fill" />
              Done
            </button>
          </>
        )}
        {(phase === 'recorded' || phase === 'sending') && (
          <>
            <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={start} disabled={phase === 'sending'}>
              Record again
            </button>
            <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={send} disabled={phase === 'sending'}>
              {phase === 'sending' ? 'Sending…' : 'Send'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default VoiceCloneRecorder;
