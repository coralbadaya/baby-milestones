import { useState } from 'react';
import { useVoiceProfiles } from '../../hooks/useVoiceProfiles';
import { supabase } from '../../utils/supabaseClient';
import { VOICE_LANGUAGES, voiceLanguageName } from '../../constants/voiceLanguages';
import { familyVoiceMessage, inviteGroups } from '../../utils/familyVoices';
import Icon from '../Icon';
import Select from '../Select';

const LANGUAGE_OPTIONS = VOICE_LANGUAGES.map(({ value, label }) => ({ value, label }));

/**
 * Invite a family member to record their voice, hear what they sent, and
 * approve it. Approving makes a voice from it, which can then read the
 * baby's stories (picked in the story's "Who reads it aloud" sheet).
 *
 * `bare`: inside a sheet that already has the title, so no card and no heading of its own.
 */
function GrandparentInviteFlow({ bare = false }) {
  const { createGrandparentInvite, getInviteUrl, profiles, approveProfile, makeVoice } = useVoiceProfiles();
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('hi');
  const [inviteUrl, setInviteUrl] = useState('');
  const [creating, setCreating] = useState(false);
  const [problem, setProblem] = useState(null);
  const [copied, setCopied] = useState(null);
  const [listening, setListening] = useState({}); // id → signed url
  const [busy, setBusy] = useState({}); // id → true
  const [notes, setNotes] = useState({}); // id → { ok, message }

  const { waiting, toHear, approved } = inviteGroups(profiles);

  const handleInvite = async () => {
    if (!name.trim()) return;
    setCreating(true);
    setProblem(null);
    try {
      const profile = await createGrandparentInvite(name.trim(), language);
      setInviteUrl(getInviteUrl(profile));
      setName('');
    } catch {
      setProblem('The invite link could not be made. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const copy = async (url, key) => {
    if (!url) return;
    try {
      await navigator.clipboard?.writeText(url);
      setCopied(key);
      setTimeout(() => setCopied((now) => (now === key ? null : now)), 2000);
    } catch {
      /* the link is shown, so it can be copied by hand */
    }
  };

  const listen = async (profile) => {
    if (listening[profile.id]) return;
    const { data, error } = await supabase.storage
      .from('voice-notes')
      .createSignedUrl(profile.sample_storage_path, 60 * 60);
    if (error || !data?.signedUrl) {
      setNotes((n) => ({ ...n, [profile.id]: { ok: false, message: 'The recording could not be opened. Please try again.' } }));
      return;
    }
    setListening((l) => ({ ...l, [profile.id]: data.signedUrl }));
  };

  /** Make the voice from an approved recording; approve first if it is not yet. */
  const approve = async (profile) => {
    setBusy((b) => ({ ...b, [profile.id]: true }));
    setNotes((n) => ({ ...n, [profile.id]: null }));
    try {
      if (profile.status !== 'active') await approveProfile(profile.id);
      const made = await makeVoice(profile.id);
      setNotes((n) => ({
        ...n,
        [profile.id]: made.ok
          ? { ok: true, message: `${profile.display_name}’s voice is ready. Pick it in a story, under “Who reads it aloud”.` }
          : { ok: false, message: familyVoiceMessage(made.message, profile.display_name) },
      }));
    } catch {
      setNotes((n) => ({ ...n, [profile.id]: { ok: false, message: 'It could not be approved just now. Please try again.' } }));
    } finally {
      setBusy((b) => ({ ...b, [profile.id]: false }));
    }
  };

  const note = (id) => notes[id] && (
    <p className={notes[id].ok ? 'voice-own__ok' : 'baby-book-studio__error'} role={notes[id].ok ? 'status' : 'alert'}>
      {notes[id].message}
    </p>
  );

  const who = (p) => (
    <span className="baby-book-invite__who">
      <strong>{p.display_name}</strong>
      <span>{voiceLanguageName(p.language)}</span>
    </span>
  );

  return (
    <div className={bare ? 'baby-book-invite baby-book-invite--bare' : 'baby-book-glass baby-book-invite'}>
      {!bare && (
        <h3 className="baby-book-section-title baby-book-invite__title">
          Invite someone
        </h3>
      )}
      <p className="baby-book-section-sub">
        They get a link to record a minute in their own voice. Once you approve it, your baby’s stories can be read aloud in it.
      </p>

      <div className="baby-book-invite__row">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Their name"
          aria-label="Their name"
          className="baby-book-invite__name"
        />
        <Select
          id="invite-language"
          label="Language"
          value={language}
          onChange={setLanguage}
          options={LANGUAGE_OPTIONS}
        />
      </div>

      <button
        type="button"
        className="baby-book-btn baby-book-btn--primary"
        onClick={handleInvite}
        disabled={creating || !name.trim()}
      >
        {creating ? 'Creating…' : 'Create invite link'}
      </button>
      {problem && <p className="baby-book-studio__error" role="alert">{problem}</p>}

      {inviteUrl && (
        <div className="baby-book-invite-link">
          <input type="text" readOnly value={inviteUrl} aria-label="Invite link" onFocus={(e) => e.target.select()} />
          <button type="button" className="baby-book-btn" onClick={() => copy(inviteUrl, 'new')}>
            {copied === 'new' ? 'Copied' : 'Copy'}
          </button>
        </div>
      )}

      {toHear.length > 0 && (
        <div className="baby-book-invite__group">
          <p className="baby-book-invite__label">Ready to hear</p>
          {toHear.map((p) => (
            <div key={p.id} className="baby-book-invite__person">
              <div className="baby-book-invite__pending-row">
                {who(p)}
                {!listening[p.id] && (
                  <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={() => listen(p)}>
                    <Icon name="play" size={16} weight="fill" />
                    Listen
                  </button>
                )}
                <button
                  type="button"
                  className="baby-book-btn baby-book-btn--primary"
                  onClick={() => approve(p)}
                  disabled={busy[p.id]}
                >
                  {busy[p.id] ? 'Making the voice…' : 'Approve voice'}
                </button>
              </div>
              {listening[p.id] && (
                <audio controls autoPlay src={listening[p.id]} className="baby-book-recorder__playback" aria-label={`${p.display_name}’s recording`} />
              )}
              {note(p.id)}
            </div>
          ))}
        </div>
      )}

      {waiting.length > 0 && (
        <div className="baby-book-invite__group">
          <p className="baby-book-invite__label">Waiting for a recording</p>
          {waiting.map((p) => {
            const url = getInviteUrl(p);
            return (
              <div key={p.id} className="baby-book-invite__pending-row">
                {who(p)}
                {url && (
                  <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={() => copy(url, p.id)}>
                    {copied === p.id ? 'Copied' : 'Copy link'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {approved.length > 0 && (
        <div className="baby-book-invite__group">
          <p className="baby-book-invite__label">Family voices</p>
          {approved.map((p) => (
            <div key={p.id} className="baby-book-invite__person">
              <div className="baby-book-invite__pending-row">
                {who(p)}
                {p.clone_provider_id ? (
                  <span className="baby-book-invite__state">Reads stories</span>
                ) : (
                  <button type="button" className="baby-book-btn" onClick={() => approve(p)} disabled={busy[p.id]}>
                    {busy[p.id] ? 'Making the voice…' : 'Make the voice'}
                  </button>
                )}
              </div>
              {note(p.id)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default GrandparentInviteFlow;
