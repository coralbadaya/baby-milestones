import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBookIdeaDefinition } from '../../../data/bookIdeasConfig';
import { BOOK_OCCASIONS, detectFestivalFromDate, occasionLabel } from '../../../data/festivalCalendar';
import { letterBirthdayLine } from '../../../utils/bookReminders';
import { useBabyIdentity } from '../../../hooks/useBabyIdentity';
import { useBabyProfiles } from '../../../hooks/useBabyProfiles';
import { ROUTES } from '../../../routes';
import Icon from '../../Icon';
import PhotoSelection from './PhotoSelection';
import { trackIdeaStudio } from './trackIdeaStudio';
import { useBackToClose } from '../../../hooks/useBackToClose';

function ThenAndNowFlow({ photos, selectedIds, onChange, onUpload, uploading, uploadError }) {
  const step = selectedIds.length === 0 ? 'parent' : selectedIds.length === 1 ? 'baby' : 'done';
  const label = step === 'parent' ? 'Choose your photo (parent)' : step === 'baby' ? 'Choose baby\'s photo' : 'Both photos chosen';

  return (
    <div className="idea-flow-stack">
      <p className="baby-book-section-sub">{label}</p>
      <PhotoSelection
        photos={photos}
        selectedIds={selectedIds}
        onChange={(ids) => onChange(ids.slice(0, 2))}
        min={2}
        max={2}
        title="Two photos for Then & Now"
        hint="Pick one portrait of you and one of your baby — order is parent first, then baby."
        onUpload={onUpload}
        uploading={uploading}
        uploadError={uploadError}
      />
    </div>
  );
}

function FestivalConfirmFlow({
  photos, selectedIds, onChange, occasionId, onOccasionChange, onUpload, uploading, uploadError,
}) {
  useEffect(() => {
    if (occasionId) return;
    const hinted = photos.map((photo) => detectFestivalFromDate(photo.capturedAt)).find(Boolean);
    if (hinted) onOccasionChange(hinted.id);
    // Suggest once from photo dates. The parent can change it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="idea-flow-stack">
      <p className="baby-book-section-sub">
        Choose the celebration. A photo date can suggest one. Nothing is labeled until you pick it.
      </p>
      <div className="baby-book-pill-row" role="group" aria-label="Celebrations">
        {BOOK_OCCASIONS.map((occasion) => (
          <button
            key={occasion.id}
            type="button"
            className={`baby-book-pill${occasionId === occasion.id ? ' baby-book-pill--active' : ''}`}
            aria-pressed={occasionId === occasion.id}
            onClick={() => onOccasionChange(occasion.id)}
          >
            {occasionLabel(occasion)}
          </button>
        ))}
      </div>
      <PhotoSelection
        photos={photos}
        selectedIds={selectedIds}
        onChange={onChange}
        min={1}
        title="Photos for this celebration"
        onUpload={onUpload}
        uploading={uploading}
        uploadError={uploadError}
      />
    </div>
  );
}

function MilestoneFlow({ entries, onChange }) {
  const addRow = () => {
    onChange([
      ...entries,
      { id: crypto.randomUUID(), date: '', weightKg: '', heightCm: '', note: '' },
    ]);
  };

  const update = (id, patch) => {
    onChange(entries.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const remove = (id) => onChange(entries.filter((e) => e.id !== id));

  return (
    <div className="idea-flow-stack">
      <p className="baby-book-section-sub">
        Enter real measurements only — we do not invent growth data. These points shape the growth chart.
      </p>
      <div className="idea-milestone-form">
        {entries.map((row) => (
          <div key={row.id} className="idea-milestone-form__row baby-book-glass">
            <label>
              <span>Date</span>
              <input type="date" value={row.date} onChange={(e) => update(row.id, { date: e.target.value })} />
            </label>
            <label>
              <span>Weight (kg)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={row.weightKg}
                onChange={(e) => update(row.id, { weightKg: e.target.value })}
              />
            </label>
            <label>
              <span>Height (cm)</span>
              <input
                type="number"
                min="0"
                step="0.1"
                value={row.heightCm}
                onChange={(e) => update(row.id, { heightCm: e.target.value })}
              />
            </label>
            <label className="idea-milestone-form__note">
              <span>Note (optional)</span>
              <input type="text" value={row.note} onChange={(e) => update(row.id, { note: e.target.value })} />
            </label>
            <button type="button" className="idea-photo-select__icon-btn" onClick={() => remove(row.id)} aria-label="Remove row">×</button>
          </div>
        ))}
      </div>
      <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={addRow}>
        Add measurement
      </button>
    </div>
  );
}

function LetterFlow({ birthDate, babyProfileId, onDone, onCancel }) {
  const { capsules, createTimeCapsule } = useBabyProfiles();
  const { babyName } = useBabyIdentity();
  const [letter, setLetter] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const heading = letterBirthdayLine(babyName, birthDate);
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
      onDone?.({ status: 'saved' });
    } catch (err) {
      setError(err.message || 'Could not save letter');
    } finally {
      setSaving(false);
    }
  };

  if (existing) {
    return (
      <div className="idea-empty baby-book-glass">
        <p className="baby-book-section-title">Letter saved</p>
        <p className="baby-book-section-sub">
          {heading}. It can be included as a closed page in print.
        </p>
      </div>
    );
  }

  return (
    <div className="idea-flow-stack">
      <p className="baby-book-section-sub">
        {`${heading}. No photos required.`}
      </p>
      <textarea
        value={letter}
        onChange={(e) => setLetter(e.target.value)}
        placeholder="Dear one, on the day you read this…"
        rows={6}
        className="baby-book-capsule-form__textarea"
      />
      {error && <p className="idea-photo-select__error" role="alert">{error}</p>}
      <div className="idea-creation-modal__actions">
        <button
          type="button"
          className="baby-book-btn baby-book-btn--primary"
          onClick={handleSave}
          disabled={saving || !letter.trim() || !babyProfileId}
        >
          {saving ? 'Saving…' : 'Save letter'}
        </button>
        <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
      {!babyProfileId && (
        <p className="idea-photo-select__warn">Sign in with a baby profile to save your letter.</p>
      )}
    </div>
  );
}

function FamilyConstellationFlow({
  photos, selectedIds, onChange, blessingCount = 0, onUpload, uploading, uploadError,
}) {
  return (
    <div className="idea-flow-stack">
      <p className="baby-book-section-sub">
        Choose family photos you have permission to print. Voice messages from Family ({blessingCount} saved) can sit with the page.
      </p>
      <PhotoSelection
        photos={photos}
        selectedIds={selectedIds}
        onChange={onChange}
        min={3}
        max={8}
        title="Family faces"
        onUpload={onUpload}
        uploading={uploading}
        uploadError={uploadError}
      />
      <Link to={ROUTES.babyBookTab('family')} className="baby-book-studio__link">
        Open Family
      </Link>
    </div>
  );
}

function IdeaCreationFlow({
  idea,
  photos,
  birthDate,
  babyProfileId,
  blessingCount = 0,
  onClose,
  onGenerate,
  uploadPhoto,
}) {
  const def = getBookIdeaDefinition(idea?.id) || {};
  const [step, setStep] = useState('edit');
  const [selectedIds, setSelectedIds] = useState(idea?.matchedPhotoIds || []);
  const [occasionId, setOccasionId] = useState('');
  const [milestoneEntries, setMilestoneEntries] = useState([
    { id: crypto.randomUUID(), date: '', weightKg: '', heightCm: '', note: '' },
  ]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    trackIdeaStudio('select', { ideaId: idea?.id, creationType: def.creationType });
  }, [idea?.id, def.creationType]);

  const minPhotos = def.suggestedPhotoCount?.min ?? 1;
  const maxPhotos = def.suggestedPhotoCount?.max ?? 50;

  const handleUpload = useCallback(async (file) => {
    if (!uploadPhoto) return;
    const row = await uploadPhoto(file);
    if (row?.id) setSelectedIds((prev) => (prev.includes(row.id) ? prev : [...prev, row.id]));
  }, [uploadPhoto]);

  const canSubmit = useMemo(() => {
    if (def.creationType === 'text-based') return false;
    if (def.creationType === 'milestone-based') {
      return milestoneEntries.some((e) => e.date && (e.weightKg || e.heightCm));
    }
    if (idea?.id === 'thenAndNow') return selectedIds.length === 2;
    if (idea?.id === 'festivalFirsts') return Boolean(occasionId) && selectedIds.length >= 1;
    return selectedIds.length >= Math.max(minPhotos, 1);
  }, [def.creationType, idea?.id, milestoneEntries, minPhotos, occasionId, selectedIds.length]);

  const startCreate = async () => {
    trackIdeaStudio('create_start', { ideaId: idea.id, creationType: def.creationType });
    setStep('processing');
    setError(null);
    try {
      const payloadIds = def.creationType === 'milestone-based'
        ? selectedIds
        : selectedIds;
      const res = await onGenerate(idea.id, payloadIds, {
        milestones: def.creationType === 'milestone-based' ? milestoneEntries : undefined,
        occasionId: idea.id === 'festivalFirsts' ? occasionId : undefined,
      });
      const outcome = res?.previewUrl || res?.status === 'saved'
        ? res
        : { status: 'failed', message: res?.message || 'The layout could not be made.' };
      setResult(outcome);
      if (outcome.previewUrl) {
        trackIdeaStudio('preview', { ideaId: idea.id, creationType: def.creationType });
      }
      setStep('done');
    } catch (err) {
      setError(err.message || 'Creation failed');
      trackIdeaStudio('create_fail', { ideaId: idea.id, creationType: def.creationType });
      setStep('edit');
    }
  };

  // The phone's Back button closes this flow; it does not leave the page.
  useBackToClose(true, onClose);

  useEffect(() => {
  // lock body scroll
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  return (
    <div className="baby-book-modal-backdrop idea-creation-backdrop" role="dialog" aria-modal="true" aria-labelledby="idea-flow-title">
      <div className="baby-book-modal baby-book-glass idea-creation-modal">
        <header className="idea-creation-modal__head">
          <button type="button" className="baby-book-shell__back" onClick={onClose}>
            <Icon name="caret-left" size={18} />
            Back
          </button>
          <h2 id="idea-flow-title" className="baby-book-section-title">{idea?.title}</h2>
        </header>

        {step === 'processing' && (
          <div className="idea-creation-status" role="status">
            <p className="baby-book-section-title">Queuing layout…</p>
            <p className="baby-book-section-sub">
              AI layout runs on our servers — this screen updates when a preview is ready. We never show a finished book until processing completes.
            </p>
          </div>
        )}

        {step === 'done' && (
          <div className="idea-creation-status">
            <p className="baby-book-section-title">
              {result?.status === 'saved'
                ? 'Letter saved'
                : result?.previewUrl
                  ? 'Preview ready'
                  : 'Could not make this layout'}
            </p>
            <p className="baby-book-section-sub">
              {result?.status === 'saved'
                ? (result.message || 'Letter saved.')
                : result?.previewUrl
                  ? (result.message || 'Your preview is ready.')
                  : (result?.message || 'The layout could not be made.')}
            </p>
            {result?.previewUrl && (
              <a href={result.previewUrl} className="baby-book-studio__link" target="_blank" rel="noreferrer">
                View preview
              </a>
            )}
            <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={onClose}>
              Done
            </button>
          </div>
        )}

        {step === 'edit' && (
          <>
            {def.creationType === 'photo-based' && idea.id === 'thenAndNow' && (
              <ThenAndNowFlow
                photos={photos}
                selectedIds={selectedIds}
                onChange={setSelectedIds}
                onUpload={uploadPhoto ? handleUpload : undefined}
              />
            )}
            {def.creationType === 'photo-based' && idea.id === 'festivalFirsts' && (
              <FestivalConfirmFlow
                photos={photos}
                selectedIds={selectedIds}
                onChange={setSelectedIds}
                occasionId={occasionId}
                onOccasionChange={setOccasionId}
                onUpload={uploadPhoto ? handleUpload : undefined}
              />
            )}
            {def.creationType === 'photo-based' && idea.id !== 'thenAndNow' && idea.id !== 'festivalFirsts' && (
              <PhotoSelection
                photos={photos}
                selectedIds={selectedIds}
                onChange={(ids) => {
                  trackIdeaStudio('photo_start', { ideaId: idea.id, creationType: def.creationType });
                  setSelectedIds(ids);
                }}
                min={minPhotos}
                max={maxPhotos}
                title={def.cta}
                hint={def.emotionalDescription}
                onUpload={uploadPhoto ? handleUpload : undefined}
              />
            )}

            {def.creationType === 'milestone-based' && (
              <>
                <MilestoneFlow entries={milestoneEntries} onChange={setMilestoneEntries} />
                <PhotoSelection
                  photos={photos}
                  selectedIds={selectedIds}
                  onChange={setSelectedIds}
                  min={0}
                  max={4}
                  title="Optional milestone photos"
                  onUpload={uploadPhoto ? handleUpload : undefined}
                />
              </>
            )}

            {def.creationType === 'family-based' && (
              <FamilyConstellationFlow
                photos={photos}
                selectedIds={selectedIds}
                onChange={setSelectedIds}
                blessingCount={blessingCount}
                onUpload={uploadPhoto ? handleUpload : undefined}
              />
            )}

            {def.creationType === 'text-based' && (
              <LetterFlow
                birthDate={birthDate}
                babyProfileId={babyProfileId}
                onCancel={onClose}
                onDone={() => {
                  trackIdeaStudio('saved', { ideaId: idea.id, creationType: def.creationType });
                  setStep('done');
                  setResult({ status: 'saved', message: 'Letter saved. It opens on their 18th birthday.' });
                }}
              />
            )}

            {error && <p className="idea-photo-select__error" role="alert">{error}</p>}

            {def.creationType !== 'text-based' && (
              <div className="idea-creation-modal__actions">
                <button
                  type="button"
                  className="baby-book-btn baby-book-btn--primary"
                  disabled={!canSubmit}
                  onClick={() => {
                    trackIdeaStudio('photo_done', { ideaId: idea.id, creationType: def.creationType });
                    startCreate();
                  }}
                >
                  Start book creation
                </button>
                <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={onClose}>
                  Cancel
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default IdeaCreationFlow;