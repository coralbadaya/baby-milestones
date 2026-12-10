import BookSheet from '../BookSheet';
import LanguageSwitchDemo from '../LanguageSwitchDemo';
import FolkTaleToggle from '../FolkTaleToggle';
import StoryScenePicker from './StoryScenePicker';
import StoryPersonaPicker from './StoryPersonaPicker';

/**
 * How the next story is written: the dream it follows, its language, its
 * narrator and art, or a folk tale. Changing these never rewrites a story
 * that already exists. Opened to write another story, its button says so.
 */
function StoryStyleSheet({
  choices,
  onChoice,
  isPlus,
  onClose,
  onWrite = null,
  writeLabel = 'Write the story',
  writing = false,
}) {
  return (
    <BookSheet
      title="Story style"
      onClose={onClose}
      size="wide"
      className="book-style"
      footer={onWrite ? (
        <div className="book-style__actions">
          <button type="button" className="baby-book-btn baby-book-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={onWrite} disabled={writing}>
            {writing ? 'Writing…' : writeLabel}
          </button>
        </div>
      ) : (
        <button type="button" className="baby-book-btn baby-book-btn--primary book-style__done" onClick={onClose}>
          Done
        </button>
      )}
    >
      <StoryScenePicker sceneId={choices.sceneId} onSceneChange={(value) => onChoice('sceneId', value)} />
      <LanguageSwitchDemo
        activeLanguage={choices.activeLanguage}
        onLanguageChange={(value) => onChoice('activeLanguage', value)}
      />
      <StoryPersonaPicker
        persona={choices.persona}
        artStyle={choices.artStyle}
        onPersonaChange={(value) => onChoice('persona', value)}
        onArtStyleChange={(value) => onChoice('artStyle', value)}
        isPlus={isPlus}
      />
      <FolkTaleToggle
        enabled={choices.folkEnabled}
        onChange={(value) => onChoice('folkEnabled', value)}
        selectedTemplateId={choices.folkTemplateId}
        onTemplateChange={(value) => onChoice('folkTemplateId', value)}
      />
    </BookSheet>
  );
}

export default StoryStyleSheet;
