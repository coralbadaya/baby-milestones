import { useId, useState } from 'react';
import { CHILD_NAME_MAX, validateChildName } from '../utils/children';

/**
 * Optional name on the Today birth-date card. Shown only while the name is empty.
 * An empty blur saves nothing, so this never writes the "Baby" fallback.
 */
function BabyNameField({ onSave }) {
  const id = useId();
  const errorId = useId();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');

  const commit = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setError('');
      return;
    }
    const nameError = validateChildName(trimmed);
    if (nameError) {
      setError(nameError);
      return;
    }
    onSave(trimmed);
  };

  return (
    <div className="td-name">
      <label htmlFor={id} className="td-name__label">Name or nickname</label>
      <input
        id={id}
        className={`td-name__input${error ? ' is-invalid' : ''}`}
        value={draft}
        maxLength={CHILD_NAME_MAX}
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="done"
        placeholder="e.g. Aarav, Mia, Little Bean"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => {
          setDraft(event.target.value);
          if (error) setError('');
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          event.currentTarget.blur();
        }}
      />
      {error && <p id={errorId} className="td-name__error">{error}</p>}
    </div>
  );
}

export default BabyNameField;
