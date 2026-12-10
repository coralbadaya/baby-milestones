import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useBabyProfiles } from '../../hooks/useBabyProfiles';
import { useBabyIdentity } from '../../hooks/useBabyIdentity';
import { useVoiceProfiles } from '../../hooks/useVoiceProfiles';
import { letterBirthdayLine } from '../../utils/bookReminders';
import { ROUTES } from '../../routes';
import { useBillingRegion } from '../../hooks/useBillingRegion';
import { formatPremiumRateLineForRegion } from '../../utils/premiumPricing';
import Icon from '../Icon';
import { printTiersLine } from '../../data/printTiers';
import FamilyCirclePanel from './FamilyCirclePanel';
import GrandparentInviteFlow from './GrandparentInviteFlow';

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
        <h2 className="baby-book-studio__section-title baby-book-capsule__title">
          {heading}
        </h2>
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
        <h2 className="baby-book-studio__section-title baby-book-capsule__title">
          {heading}
        </h2>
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
      <h2 className="baby-book-studio__section-title baby-book-capsule__title">
        {heading}
      </h2>
      <p className="baby-book-section-sub">
        Write it now. It stays sealed — in the app and as a closed page in the printed book — until that birthday.
      </p>
      <textarea
        value={letter}
        onChange={(e) => setLetter(e.target.value)}
        placeholder="Dear one, on the day you read this…"
        aria-label="Your letter"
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
    </div>
  );
}

function FamilyCircleTab({ birthDate }) {
  const { babyProfileId: activeProfileId } = useBabyIdentity();
  const { blessings } = useVoiceProfiles();
  const { region } = useBillingRegion();
  const giftPrice = formatPremiumRateLineForRegion(region || 'IN').gift;
  const [inviteOpen, setInviteOpen] = useState(false);
  const people = familyPeople(blessings);

  return (
    <div className="baby-book-family">
      <FamilyCirclePanel
        people={people}
        blessings={blessings}
        inviteOpen={inviteOpen}
        onInvite={() => setInviteOpen(true)}
      />
      {inviteOpen && <GrandparentInviteFlow />}

      <TimeCapsulePanel birthDate={birthDate} babyProfileId={activeProfileId} />

      <section className="baby-book-glass baby-book-family__keep" aria-labelledby="family-keep-heading">
        <h2 id="family-keep-heading" className="baby-book-studio__section-title">Print and gift</h2>
        <ul className="baby-book-doors baby-book-doors--inside">
          <li>
            <Link to={ROUTES.premium} className="baby-book-door">
              <span className="baby-book-tile baby-book-tile--coral" aria-hidden="true">
                <Icon name="printer" size={22} />
              </span>
              <span className="baby-book-door__copy">
                <span className="baby-book-door__title">A printed book</span>
                <span className="baby-book-door__desc">{printTiersLine()} Plus members save 20%.</span>
              </span>
              <Icon name="caret-right" size={18} className="baby-book-door__go" />
            </Link>
          </li>
          <li>
            <Link to={ROUTES.premium} className="baby-book-door">
              <span className="baby-book-tile baby-book-tile--gold" aria-hidden="true">
                <Icon name="gift" size={22} />
              </span>
              <span className="baby-book-door__copy">
                <span className="baby-book-door__title">Gift Plus to a grandparent</span>
                <span className="baby-book-door__desc">
                  {giftPrice} one-time. They can see the book and leave voice messages.
                </span>
              </span>
              <Icon name="caret-right" size={18} className="baby-book-door__go" />
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}

export default FamilyCircleTab;
