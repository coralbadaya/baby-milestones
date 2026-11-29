import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import Icon from '../Icon';
import BirthDatePicker from '../BirthDatePicker';
import ChildAvatar from './ChildAvatar';
import { useBabyIdentity } from '../../hooks/useBabyIdentity';
import { interact } from '../../utils/haptics';
import { ROUTES } from '../../routes';
import {
  CHILD_ACCENTS,
  CHILD_NAME_MAX,
  CHILD_RELATIONS,
  isGiftRelation,
  nextAccent,
  validateChildName,
} from '../../utils/children';

const ACCENT_LABELS = {
  peach: 'Peach',
  mint: 'Mint',
  lavender: 'Lavender',
  rose: 'Rose',
  'baby-blue': 'Sky',
  gold: 'Sunshine',
};

/** Escape closes; Tab stays inside the sheet. */
function useSheetKeys(sheetRef, onClose) {
  return (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab' || !sheetRef.current) return;
    const focusable = [...sheetRef.current.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), a[href]',
    )];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
}

function SheetFrame({ titleId, onClose, children, className = '' }) {
  const sheetRef = useRef(null);
  const onKeyDown = useSheetKeys(sheetRef, onClose);

  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    sheetRef.current?.querySelector('input, button:not(.kid-sheet__close)')?.focus();
    return () => { document.body.style.overflow = overflow; };
  }, []);

  return createPortal(
    <div
      className="kid-backdrop"
      onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div
        ref={sheetRef}
        className={`kid-sheet${className ? ` ${className}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
      >
        <span className="kid-sheet__grabber" aria-hidden="true" />
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Signed out: one child lives in this browser; more needs an account. */
function SignInSheet({ onClose }) {
  const titleId = useId();
  return (
    <SheetFrame titleId={titleId} onClose={onClose} className="kid-sheet--signin">
      <header className="kid-sheet__head">
        <span className="kid-stack" aria-hidden="true">
          <ChildAvatar name="" accent="peach" />
          <ChildAvatar name="" accent="mint" />
          <ChildAvatar name="" accent="lavender" />
        </span>
        <button type="button" className="kid-sheet__close" onClick={onClose} aria-label="Close">
          <Icon name="close" size={18} />
        </button>
      </header>
      <h2 id={titleId} className="kid-sheet__title">Keep every little one in one place</h2>
      <p className="kid-sheet__lede">
        Sign in free to add a second child, or a grandchild, niece, nephew or friend&apos;s baby
        you are making a book for. Each one keeps their own milestones, vaccines and book.
      </p>
      <div className="kid-sheet__actions">
        <Link to={ROUTES.signup} className="btn-primary kid-sheet__primary" onClick={onClose}>
          Create a free account
          <Icon name="arrow-right" size={18} weight="bold" />
        </Link>
        <Link to={ROUTES.login} className="kid-sheet__secondary" onClick={onClose}>
          I already have one
        </Link>
      </div>
    </SheetFrame>
  );
}

/**
 * Add a child, or edit / remove one.
 * @param {{ child?: object, onClose: () => void, onSaved?: (child: object) => void }} props
 */
function ChildForm({ child, onClose, onSaved }) {
  const { children, addChild, updateChild, removeChild } = useBabyIdentity();
  const editing = Boolean(child);
  const titleId = useId();
  const nameId = useId();
  const birthLabelId = useId();
  const nameErrorId = useId();

  const [relation, setRelation] = useState(child?.relation || (children.length ? '' : 'mine'));
  const [name, setName] = useState(child?.name || '');
  const [birthDate, setBirthDate] = useState(child?.birthDate || '');
  const [accent, setAccent] = useState(child?.accent || nextAccent(children));
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(false);

  const nameError = validateChildName(name);
  const shownName = name.trim();
  const firstName = shownName.split(/\s+/)[0] || '';
  const canRemove = editing && children.length > 1;

  const save = async (event) => {
    event.preventDefault();
    setTouched(true);
    if (nameError || saving) return;
    setSaving(true);
    setError('');
    const form = { name: shownName, birthDate, relation: relation || 'mine', accent };
    const result = editing ? await updateChild(child.id, form) : await addChild(form);
    setSaving(false);
    if (!result.ok) {
      setError(result.message);
      interact('error', 'error');
      return;
    }
    interact('check', 'success');
    onSaved?.(result.child || { ...child, ...form });
    onClose();
  };

  const remove = async () => {
    setSaving(true);
    setError('');
    const result = await removeChild(child.id);
    setSaving(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    interact('tap', 'medium');
    onClose();
  };

  let submitLabel = 'Add child';
  if (editing) submitLabel = 'Save changes';
  else if (firstName) submitLabel = `Add ${firstName}`;

  return (
    <SheetFrame titleId={titleId} onClose={onClose}>
      <header className="kid-sheet__head">
        <span className="kid-sheet__preview">
          <ChildAvatar name={shownName} accent={accent} size="lg" />
          <span className="kid-sheet__heading">
            <h2 id={titleId} className="kid-sheet__title">
              {editing ? `Edit ${child.name || 'child'}` : 'Add a child'}
            </h2>
            <span className="kid-sheet__hint">
              {isGiftRelation(relation)
                ? 'Lovely for a gift. Private until you share it.'
                : 'Each child keeps their own milestones, vaccines and book.'}
            </span>
          </span>
        </span>
        <button type="button" className="kid-sheet__close" onClick={onClose} aria-label="Close">
          <Icon name="close" size={18} />
        </button>
      </header>

      {confirmRemove ? (
        <div className="kid-remove" role="alertdialog" aria-labelledby={`${titleId}-remove`}>
          <span className="kid-remove__icon" aria-hidden="true"><Icon name="trash" size={22} /></span>
          <h3 id={`${titleId}-remove`} className="kid-remove__title">Remove {child.name || 'this child'}?</h3>
          <p className="kid-remove__copy">
            Their milestones, firsts, vaccines, photos, stories and letters are deleted with them.
            This cannot be undone.
          </p>
          {error && <p className="kid-form__error" role="alert">{error}</p>}
          <div className="kid-remove__actions">
            <button type="button" className="kid-sheet__secondary" onClick={() => setConfirmRemove(false)} disabled={saving}>
              Keep {child.name || 'them'}
            </button>
            <button type="button" className="kid-remove__go" onClick={remove} disabled={saving}>
              {saving ? 'Removing…' : 'Remove for good'}
            </button>
          </div>
        </div>
      ) : (
        <form className="kid-form" onSubmit={save} noValidate>
          <fieldset className="kid-form__group">
            <legend className="kid-form__label">Who is this for?</legend>
            <div className="kid-relations">
              {CHILD_RELATIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`kid-relation${relation === option.id ? ' is-on' : ''}`}
                  aria-pressed={relation === option.id}
                  onClick={() => { setRelation(option.id); interact('tap', 'selection'); }}
                >
                  <Icon name={option.icon} size={20} />
                  <span>{option.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="kid-form__group">
            <label htmlFor={nameId} className="kid-form__label">Name or nickname</label>
            <input
              id={nameId}
              className={`kid-input${touched && nameError ? ' is-invalid' : ''}`}
              value={name}
              maxLength={CHILD_NAME_MAX}
              autoComplete="off"
              autoCapitalize="words"
              placeholder="e.g. Aarav, Mia, Little Bean"
              aria-invalid={touched && Boolean(nameError)}
              aria-describedby={touched && nameError ? nameErrorId : undefined}
              onChange={(event) => setName(event.target.value)}
              onBlur={() => setTouched(true)}
            />
            {touched && nameError && <p id={nameErrorId} className="kid-form__error">{nameError}</p>}
          </div>

          <div className="kid-form__group">
            <span className="kid-form__label-row">
              <span id={birthLabelId} className="kid-form__label">Birthday</span>
              <span className="kid-form__optional">Optional</span>
            </span>
            <div className="kid-birthday">
              <BirthDatePicker
                value={birthDate}
                onChange={setBirthDate}
                labelId={birthLabelId}
                variant="row"
                subjectName={firstName}
                placeholder="Add their birthday"
                confirmLabel="Use this date"
              />
            </div>
          </div>

          <fieldset className="kid-form__group">
            <legend className="kid-form__label">Their colour</legend>
            <div className="kid-swatches">
              {CHILD_ACCENTS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`kid-swatch kid-accent--${option}${accent === option ? ' is-on' : ''}`}
                  aria-pressed={accent === option}
                  aria-label={ACCENT_LABELS[option]}
                  title={ACCENT_LABELS[option]}
                  onClick={() => { setAccent(option); interact('tap', 'selection'); }}
                >
                  {accent === option && <Icon name="check" size={16} />}
                </button>
              ))}
            </div>
          </fieldset>

          {error && <p className="kid-form__error" role="alert">{error}</p>}

          <button type="submit" className="btn-primary kid-sheet__primary" disabled={saving}>
            {saving ? 'Saving…' : submitLabel}
            {!saving && !editing && <Icon name="arrow-right" size={18} weight="bold" />}
          </button>

          {canRemove && (
            <button type="button" className="kid-form__remove" onClick={() => setConfirmRemove(true)}>
              <Icon name="trash" size={16} />
              Remove {child.name || 'this child'}
            </button>
          )}
        </form>
      )}
    </SheetFrame>
  );
}

/**
 * The sheet for adding or editing a child. Signed out, adding asks the person to sign in.
 * @param {{ child?: object, signedIn: boolean, onClose: () => void, onSaved?: (child: object) => void }} props
 */
function ChildSheet({ child, signedIn, onClose, onSaved }) {
  if (!signedIn && !child) return <SignInSheet onClose={onClose} />;
  return <ChildForm child={child} onClose={onClose} onSaved={onSaved} />;
}

export default ChildSheet;
