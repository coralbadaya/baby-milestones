import { useState } from 'react';
import { useVoiceProfiles } from '../../hooks/useVoiceProfiles';
import Select from '../Select';

const LANGUAGE_OPTIONS = [
  { value: 'hi', label: 'हिन्दी' },
  { value: 'en', label: 'English' },
  { value: 'ta', label: 'தமிழ்' },
  { value: 'te', label: 'తెలుగు' },
];

/** `bare`: inside a sheet that already has the title, so no card and no heading of its own. */
function GrandparentInviteFlow({ bare = false }) {
  const { createGrandparentInvite, getInviteUrl, profiles, approveProfile } = useVoiceProfiles();
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('hi');
  const [inviteUrl, setInviteUrl] = useState('');
  const [creating, setCreating] = useState(false);

  const pendingGrandparents = profiles.filter(
    (p) => p.role === 'grandparent' && p.status === 'pending',
  );

  const handleInvite = async () => {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const profile = await createGrandparentInvite(name.trim(), language);
      setInviteUrl(getInviteUrl(profile));
    } finally {
      setCreating(false);
    }
  };

  const copyLink = () => {
    if (inviteUrl) navigator.clipboard?.writeText(inviteUrl);
  };

  return (
    <div className={bare ? 'baby-book-invite baby-book-invite--bare' : 'baby-book-glass baby-book-invite'}>
      {!bare && (
        <h3 className="baby-book-section-title baby-book-invite__title">
          Invite someone
        </h3>
      )}
      <p className="baby-book-section-sub">
        They get a link to leave a short message in their language.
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

      {inviteUrl && (
        <div className="baby-book-invite-link">
          <input type="text" readOnly value={inviteUrl} aria-label="Invite link" />
          <button type="button" className="baby-book-btn" onClick={copyLink}>
            Copy
          </button>
        </div>
      )}

      {pendingGrandparents.length > 0 && (
        <div className="baby-book-invite__pending">
          <p className="baby-book-section-sub">Waiting for a recording</p>
          {pendingGrandparents.map((p) => (
            <div key={p.id} className="baby-book-invite__pending-row">
              <span>{p.display_name}</span>
              {p.sample_storage_path && (
                <button type="button" className="baby-book-btn" onClick={() => approveProfile(p.id)}>
                  Approve voice
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default GrandparentInviteFlow;
