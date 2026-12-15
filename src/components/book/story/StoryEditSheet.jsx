import { useId, useState } from 'react';
import { PAGE_TYPE_LABELS } from '../../../utils/storyGeneration';
import { STORY_NOTES_MAX, STORY_PHOTOS_MAX } from '../../../utils/storyPrompt';
import Icon from '../../Icon';
import BookSheet from '../BookSheet';
import BookTabs from '../BookTabs';
import StoryStylePanels from './StoryStylePanels';

const MAX_PAGES = 12;
const ID = 'story-edit';

/**
 * One place to change a month's story, two ways:
 *
 *  - "Your words": the title and each page as a box to type in. Starting
 *    from the story every month begins with, it becomes the parent's.
 *  - "Write with AI": a few lines about the month, the month's photos, and
 *    the style (dream, language, tone, folk tale); the writer does the rest.
 *
 * `startOn` is the tab to open on ('words' or 'ai').
 */
function StoryEditSheet({
  month,
  story,
  startOn = 'words',
  signedOut = false,
  onSave,
  onClose,
  choices,
  onChoice,
  isPlus = false,
  notes = '',
  onNotes,
  photos = [],
  usePhotos = true,
  onUsePhotos,
  canWrite = true,
  writing = false,
  writeError = null,
  allowance = null,
  keepsOld = false,
  onWrite,
  onSignIn,
}) {
  const titleId = useId();
  const notesId = useId();
  const [tab, setTab] = useState(startOn);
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

  const tabs = [
    { id: 'words', label: 'Your words', hint: 'Edit any line' },
    { id: 'ai', label: 'Write with AI', hint: 'Notes, photos, style' },
  ];
  const shown = photos.slice(0, STORY_PHOTOS_MAX);

  const wordsFooter = (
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
  );

  const aiFooter = (
    <div className="book-sheet__stack">
      {writeError && <p className="baby-book-studio__error" role="alert">{writeError}</p>}
      {signedOut ? (
        <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={onSignIn}>
          Sign in to have it written
        </button>
      ) : canWrite ? (
        <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={onWrite} disabled={writing}>
          <Icon name="sparkles" size={16} />
          {writing ? 'Writing… about 15 seconds' : `Write month ${month}’s story`}
        </button>
      ) : (
        <p className="book-edit__note">You have used your free stories. You can still edit every word yourself.</p>
      )}
      {allowance && canWrite && !signedOut && <p className="book-edit__note">{allowance}</p>}
    </div>
  );

  return (
    <BookSheet
      title={`Month ${month}’s story`}
      onClose={onClose}
      size="tall"
      className="book-edit"
      footer={tab === 'words' ? wordsFooter : aiFooter}
    >
      <BookTabs tabs={tabs} value={tab} onChange={setTab} idBase={ID} label="How to change this story" />

      <div role="tabpanel" id={`${ID}-panel-words`} aria-labelledby={`${ID}-tab-words`} hidden={tab !== 'words'} className="book-edit__panel">
        {tab === 'words' && (
          <>
            <label className="book-edit__field" htmlFor={titleId}>
              <span className="book-choice__label">Title</span>
              <input
                id={titleId}
                className="book-edit__title"
                value={title}
                maxLength={120}
                onChange={(event) => setTitle(event.target.value)}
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
          </>
        )}
      </div>

      <div role="tabpanel" id={`${ID}-panel-ai`} aria-labelledby={`${ID}-tab-ai`} hidden={tab !== 'ai'} className="book-edit__panel">
        {tab === 'ai' && (
          <>
            <label className="book-edit__field" htmlFor={notesId}>
              <span className="book-choice__label">What happened this month?</span>
              <textarea
                id={notesId}
                className="book-edit__text book-edit__notes"
                value={notes}
                rows={3}
                maxLength={STORY_NOTES_MAX}
                placeholder="Waved at the dog. Hated peas. Fell asleep on Grandpa’s shoulder at the wedding."
                onChange={(event) => onNotes?.(event.target.value)}
              />
              <span className="book-edit__count">
                A few real moments make it your story, not anyone’s. {notes.length}/{STORY_NOTES_MAX}
              </span>
            </label>

            {shown.length > 0 ? (
              <label className="story-photos">
                <span className="story-photos__thumbs" aria-hidden="true">
                  {shown.map((photo) => <img key={photo.id} src={photo.data_url} alt="" loading="lazy" decoding="async" />)}
                </span>
                <span className="story-photos__copy">
                  <strong>Look at month {month}’s photos</strong>
                  <span>
                    {shown.length === 1 ? 'This photo is' : `These ${shown.length} photos are`} sent to the AI service
                    that writes the story, so it can mention what is in {shown.length === 1 ? 'it' : 'them'}.
                  </span>
                </span>
                <input type="checkbox" checked={usePhotos} onChange={(event) => onUsePhotos?.(event.target.checked)} />
              </label>
            ) : (
              <p className="story-notice">
                {signedOut
                  ? 'Sign in, and the story can mention what is in this month’s photos.'
                  : `Add photos to month ${month} and the story can mention what is in them.`}
              </p>
            )}

            <StoryStylePanels choices={choices} onChoice={onChoice} isPlus={isPlus} />

            <p className="book-edit__note">
              Written by AI from what you give it. Read it through: you can change every word.
              {keepsOld ? ' The story you have now stays under “Stories you have written”.' : ''}
            </p>
          </>
        )}
      </div>
    </BookSheet>
  );
}

export default StoryEditSheet;
