import { useId, useState } from 'react';
import { PAGE_TYPE_LABELS } from '../../../utils/storyGeneration';
import Icon from '../../Icon';
import BookSheet from '../BookSheet';

const MAX_PAGES = 12;

/**
 * The month's story in the parent's own words: its title, and each page as a
 * box to type in. Starting from the sample story, it becomes theirs.
 */
function StoryEditSheet({ month, story, signedOut = false, onSave, onClose }) {
  const titleId = useId();
  const [title, setTitle] = useState(story?.title || '');
  const [pages, setPages] = useState(() => {
    const start = (story?.pages || []).filter((page) => page?.text);
    return start.length ? start.map((page) => ({ type: page.type || 'body', text: page.text })) : [{ type: 'body', text: '' }];
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const setPage = (index, text) => setPages((prev) => prev.map((page, i) => (i === index ? { ...page, text } : page)));
  const removePage = (index) => setPages((prev) => prev.filter((_, i) => i !== index));
  const addPage = () => setPages((prev) => [...prev, { type: 'body', text: '' }]);
  const hasWords = pages.some((page) => page.text.trim());

  const save = async () => {
    setSaving(true);
    setError(null);
    const result = await onSave({ title, pages });
    setSaving(false);
    if (result?.ok) onClose();
    else setError(result?.error || 'Your changes could not be saved.');
  };

  return (
    <BookSheet
      title={`Month ${month}’s story`}
      onClose={onClose}
      size="tall"
      className="book-edit"
      footer={(
        <div className="book-sheet__stack">
          {error && <p className="baby-book-studio__error" role="alert">{error}</p>}
          <div className="book-style__actions">
            <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={onClose}>Cancel</button>
            <button
              type="button"
              className="baby-book-btn baby-book-btn--primary"
              onClick={save}
              disabled={saving || !hasWords}
            >
              {saving ? 'Saving…' : 'Save story'}
            </button>
          </div>
          {signedOut && (
            <p className="book-edit__note">Saved on this phone. Sign in to keep it on every phone.</p>
          )}
        </div>
      )}
    >
      <label className="book-edit__field" htmlFor={titleId}>
        <span className="book-choice__label">Title</span>
        <input
          id={titleId}
          className="book-edit__title"
          value={title}
          maxLength={120}
          onChange={(event) => setTitle(event.target.value)}
          data-autofocus
        />
      </label>

      <ol className="book-edit__pages">
        {pages.map((page, index) => (
          <li key={index} className="book-edit__page">
            <div className="book-edit__page-head">
              <span className="book-choice__label">
                {`Page ${index + 1}`}
                {PAGE_TYPE_LABELS[page.type] && page.type !== 'body' ? ` · ${PAGE_TYPE_LABELS[page.type]}` : ''}
              </span>
              {pages.length > 1 && (
                <button
                  type="button"
                  className="book-edit__remove"
                  onClick={() => removePage(index)}
                  aria-label={`Remove page ${index + 1}`}
                >
                  <Icon name="trash" size={16} />
                </button>
              )}
            </div>
            <textarea
              className="book-edit__text"
              value={page.text}
              rows={3}
              maxLength={2000}
              aria-label={`Page ${index + 1}`}
              onChange={(event) => setPage(index, event.target.value)}
            />
          </li>
        ))}
      </ol>

      {pages.length < MAX_PAGES && (
        <button type="button" className="book-edit__add" onClick={addPage}>
          <Icon name="plus" size={16} weight="bold" />
          Add a page
        </button>
      )}
    </BookSheet>
  );
}

export default StoryEditSheet;
