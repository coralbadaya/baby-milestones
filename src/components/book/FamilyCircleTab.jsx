import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useBabyProfiles } from '../../hooks/useBabyProfiles';
import { useBabyIdentity } from '../../hooks/useBabyIdentity';
import { useVoiceProfiles } from '../../hooks/useVoiceProfiles';
import { letterBirthdayLine } from '../../utils/bookReminders';
import { ROUTES } from '../../routes';
import { useBillingRegion } from '../../hooks/useBillingRegion';
import { formatPremiumRateLineForRegion } from '../../utils/premiumPricing';
import Icon from '../Icon';
import FamilyCirclePanel from './FamilyCirclePanel';
import GrandparentInviteFlow from './GrandparentInviteFlow';
import PrintTierCards from './PrintTierCards';
import VoiceBlessingsFeed from './VoiceBlessingsFeed';

function familyPeople(blessings) {
  const people = [];
  const seen = new Set();
  for (const blessing of blessings || []) {
    const name = blessing?.voice_profiles?.display_name?.trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    people.push({ id: blessing.id, name });
  }
  return people;
}

function TimeCapsulePanel({ birthDate, babyProfileId }) {
  const { babyName } = useBabyIdentity();
  const { capsules, createTimeCapsule, updateTimeCapsule, deleteTimeCapsule } = useBabyProfiles();
  const heading = letterBirthdayLine(babyName, birthDate);
  const [letter, setLetter] = useState('');
  const [mode, setMode] = useState('write');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // One sealed letter per child.
  const existing = capsules.find((c) => c.baby_profile_id === babyProfileId);

  const handleSave = async () => {
    if (!letter.trim() || !babyProfileId) return;
    setSaving(true);
    setError(null);
    try {
      const birth = birthDate ? new Date(birthDate) : new Date();
      const unlockAt = new Date(birth);
      unlockAt.setFullYear(birth.getFullYear() + 18);

      await createTimeCapsule({
        babyProfileId,
        contentText: letter.trim(),
        unlockAt: unlockAt.toISOString(),
        sealedForPrint: true,
      });
      setLetter('');
    } catch {
      setError('This letter could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async () => {
    if (!letter.trim() || !existing) return;
    setSaving(true);
    setError(null);
    try {
      await updateTimeCapsule(existing.id, letter.trim());
      setEditing(false);
    } catch {
      setError('This letter could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!existing) return;
    setSaving(true);
    setError(null);
    try {
      await deleteTimeCapsule(existing.id);
      setLetter('');
      setEditing(false);
    } catch {
      setError('This letter could not be deleted.');
    } finally {
      setSaving(false);
    }
  };

  if (existing && !editing) {
    return (
      <div className="baby-book-capsule baby-book-glass">
        <div className="baby-book-capsule__seal baby-book-tile baby-book-tile--gold" aria-hidden="true">
          <Icon name="lock" size={24} />
        </div>
        <h3 className="baby-book-section-title baby-book-capsule__title">
          {heading}
        </h3>
        <p className="baby-book-section-sub baby-book-capsule__sub">
          Sealed until age 18 for your child, and included as a sealed page in the printed hardcover. You can still read and change it.
        </p>
        <p className="baby-book-capsule__letter">{existing.content_text}</p>
        <div className="baby-book-capsule__actions">
          <button
            type="button"
            className="baby-book-btn baby-book-btn--primary"
            onClick={() => {
              setLetter(existing.content_text || '');
              setEditing(true);
              setError(null);
            }}
          >
            Edit letter
          </button>
          <button
            type="button"
            className="baby-book-btn baby-book-btn--ghost"
            onClick={handleDelete}
            disabled={saving}
          >
            {saving ? 'Deleting…' : 'Delete letter'}
          </button>
        </div>
        {error && <p className="baby-book-studio__error" role="alert">{error}</p>}
      </div>
    );
  }

  if (existing && editing) {
    return (
      <div className="baby-book-glass baby-book-capsule-form">
        <h3 className="baby-book-section-title baby-book-capsule__title">
          {heading}
        </h3>
        <textarea
          value={letter}
          onChange={(e) => setLetter(e.target.value)}
          rows={4}
          className="baby-book-capsule-form__textarea"
        />
        <div className="baby-book-capsule__actions">
          <button
            type="button"
            className="baby-book-btn baby-book-btn--primary"
            onClick={handleUpdate}
            disabled={saving || !letter.trim()}
          >
            {saving ? 'Saving…' : 'Save letter'}
          </button>
          <button
            type="button"
            className="baby-book-btn baby-book-btn--ghost"
            onClick={() => setEditing(false)}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
        {error && <p className="baby-book-studio__error" role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <div className="baby-book-glass baby-book-capsule-form">
      <h3 className="baby-book-section-title baby-book-capsule__title">
        {heading}
      </h3>
      <p className="baby-book-section-sub">
        Write it now. It stays sealed — in the app and as a closed page in the printed book — until that birthday.
      </p>
      <div className="baby-book-pill-row baby-book-capsule-form__modes">
        <button
          type="button"
          className={`baby-book-pill${mode === 'write' ? ' baby-book-pill--active' : ''}`}
          onClick={() => setMode('write')}
        >
          Write it
        </button>
        <button
          type="button"
          className={`baby-book-pill${mode === 'record' ? ' baby-book-pill--active' : ''}`}
          onClick={() => setMode('record')}
        >
          Record it
        </button>
      </div>
      {mode === 'write' ? (
        <>
          <textarea
            value={letter}
            onChange={(e) => setLetter(e.target.value)}
            placeholder="Dear one, on the day you read this…"
            rows={4}
            className="baby-book-capsule-form__textarea"
          />
          <button
            type="button"
            className="baby-book-btn baby-book-btn--primary baby-book-capsule-form__submit"
            onClick={handleSave}
            disabled={saving || !letter.trim()}
          >
            {saving ? 'Sealing…' : 'Seal letter'}
          </button>
          {error && <p className="baby-book-studio__error" role="alert">{error}</p>}
        </>
      ) : (
        <p className="baby-book-section-sub">
          Voice recording for time capsule — use the{' '}
          <Link to={ROUTES.babyBookTab('stories')} className="baby-book-studio__link">
            Stories tab
          </Link>
          {' '}voice recorder, then seal from Family settings (coming soon).
        </p>
      )}
    </div>
  );
}

function FamilyCircleTab({ birthDate }) {
  const navigate = useNavigate();
  const { babyProfileId: activeProfileId } = useBabyIdentity();
  const { blessings } = useVoiceProfiles();
  const { region } = useBillingRegion();
  const giftPrice = formatPremiumRateLineForRegion(region || 'IN').gift;
  const [inviteOpen, setInviteOpen] = useState(false);
  const people = familyPeople(blessings);

  return (
    <div className="baby-book-family">
      <h2 className="baby-book-section-title">Family</h2>
      <p className="baby-book-section-sub">
        The people who love them most — voice messages, a letter for their 18th birthday, and a printed keepsake.
      </p>

      <FamilyCirclePanel
        people={people}
        blessings={blessings}
        onInvite={() => setInviteOpen(true)}
      />

      <section className="baby-book-family__blessings">
        <h3 className="baby-book-section-title baby-book-family__blessings-title">Voice blessings</h3>
        <VoiceBlessingsFeed blessings={blessings} onInvite={() => setInviteOpen(true)} />
      </section>
      {inviteOpen && <GrandparentInviteFlow />}

      <TimeCapsulePanel birthDate={birthDate} babyProfileId={activeProfileId} />

      <h3 className="baby-book-family__section-label">Keepsake Press</h3>
      <PrintTierCards onSelect={() => navigate(ROUTES.premium)} />

      <div className="baby-book-glass baby-book-family__gift">
        <h3 className="baby-book-section-title baby-book-family__gift-title">Grandparent gift</h3>
        <p className="baby-book-section-sub">
          Give the first year — {giftPrice} one-time. View-only feed plus voice blessings.
        </p>
        <Link to={ROUTES.premium} className="baby-book-btn baby-book-btn--primary">
          Gift Yarn Trails Plus · {giftPrice}
        </Link>
      </div>
    </div>
  );
}

export default FamilyCircleTab;
