import { useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { usePageMeta } from '../utils/pageMeta';
import VoiceCloneRecorder from '../components/book/VoiceCloneRecorder';
import { supabase } from '../utils/supabaseClient';
import { inviteSamplePath } from '../hooks/useVoiceProfiles';
import { voiceLanguageName } from '../constants/voiceLanguages';
import '../styles/baby-book.css';

/**
 * The page a family member opens from an invite link: they record up to a
 * minute, listen back and send it. The parent then hears it, and approves it
 * before a voice is made from it to read the baby's stories.
 */
function VoiceInvite() {
  const { token } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [done, setDone] = useState(false);
  const [consent, setConsent] = useState(false);

  usePageMeta({
    title: 'Record your voice',
    description: 'Leave a voice blessing for your grandchild — Yarn Trails Album.',
    robots: 'noindex, nofollow',
  });

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    supabase
      .rpc('get_voice_invite', { p_token: token })
      .then(({ data, error }) => {
        const row = Array.isArray(data) ? data[0] : data;
        setProfile(error ? null : row || null);
        setLoading(false);
      });
  }, [token]);

  const send = async (blob) => {
    if (!profile || !token) throw new Error('No invite');
    const { path, contentType } = inviteSamplePath(token, profile.id, blob?.type);
    const { error: uploadErr } = await supabase.storage.from('voice-notes').upload(path, blob, { contentType });
    if (uploadErr) throw uploadErr;
    const { error } = await supabase.rpc('accept_voice_invite', {
      p_token: token,
      p_sample_storage_path: path,
    });
    if (error) throw error;
    setDone(true);
  };

  if (loading) {
    return (
      <div className="baby-book-shell" style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p>Loading invite…</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="baby-book-shell" style={{ minHeight: '100dvh', padding: '2rem' }}>
        <p>This invite link is invalid or has expired.</p>
      </div>
    );
  }

  const name = profile.display_name || '';
  const language = voiceLanguageName(profile.language);

  if (done) {
    return (
      <div className="baby-book-shell" style={{ minHeight: '100dvh', padding: '2rem' }}>
        <div className="baby-book-glass" style={{ padding: '1.5rem', maxWidth: 420, margin: '0 auto' }}>
          <h1 className="baby-book-section-title">Thank you{name ? `, ${name}` : ''}!</h1>
          <p className="baby-book-section-sub">
            Your recording has been sent. The parents will listen to it first; once they approve it,
            the baby’s bedtime stories can be read aloud in your voice.
          </p>
          <p className="baby-book-section-sub">
            You can close this page. To send a new recording, open the same link again.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="baby-book-shell" style={{ minHeight: '100dvh', padding: '1rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <h1 className="baby-book-section-title">
          {name ? `${name}, record your voice` : 'Record your voice'}
        </h1>
        <p className="baby-book-section-sub">
          Speak for 30 to 60 seconds{language ? `, in ${language}` : ''}: tell a short story, sing a lullaby,
          or say what you would say at bedtime. Somewhere quiet is best.
          The baby’s stories can then be read aloud in your voice.
        </p>

        <div className="baby-book-consent baby-book-glass" style={{ padding: '1rem' }}>
          <label>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>
              This is my own voice. I agree to a copy of it being made to read this family’s stories
              aloud, for nothing else. The parents can delete it at any time.
            </span>
          </label>
        </div>

        <VoiceCloneRecorder onSend={send} disabled={!consent} />
      </div>
    </div>
  );
}

export default VoiceInvite;
