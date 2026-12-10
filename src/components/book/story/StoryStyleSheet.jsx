import { useState } from 'react';
import { getStoryLanguage } from '../../../constants/storyLanguages';
import { getStoryScene } from '../../../data/storyScenes';
import { STORY_PERSONAS } from '../../../utils/storyGeneration';
import BookSheet from '../BookSheet';
import BookTabs from '../BookTabs';
import LanguageSwitchDemo from '../LanguageSwitchDemo';
import FolkTaleToggle from '../FolkTaleToggle';
import StoryScenePicker from './StoryScenePicker';
import StoryPersonaPicker from './StoryPersonaPicker';

const ID = 'story-style';

/**
 * How the next story is written: the dream it follows, its language, its
 * narrator and art, or a folk tale, one tab at a time. Each tab shows the
 * choice inside it, so nothing is hidden. Changing these never rewrites a
 * story that already exists. Opened to write another story, its button says so.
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
  const [tab, setTab] = useState(choices.folkEnabled ? 'folk' : 'dream');

  const tabs = [
    { id: 'dream', label: 'Dream', hint: choices.folkEnabled ? 'Folk tale' : getStoryScene(choices.sceneId).title },
    { id: 'language', label: 'Language', hint: getStoryLanguage(choices.activeLanguage).nativeLabel },
    {
      id: 'voice',
      label: 'Voice',
      hint: isPlus ? STORY_PERSONAS.find((p) => p.id === choices.persona)?.label || 'Gentle narrator' : 'Plus',
    },
    { id: 'folk', label: 'Folk tale', hint: choices.folkEnabled ? 'On' : 'Off' },
  ];

  const panel = (id, children) => (
    <div
      role="tabpanel"
      id={`${ID}-panel-${id}`}
      aria-labelledby={`${ID}-tab-${id}`}
      hidden={tab !== id}
      className="book-style__panel"
    >
      {tab === id && children}
    </div>
  );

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
      <BookTabs tabs={tabs} value={tab} onChange={setTab} idBase={ID} label="Story style" className="book-style__tabs" />

      {panel('dream', (
        <StoryScenePicker
          sceneId={choices.sceneId}
          onSceneChange={(value) => onChoice('sceneId', value)}
          disabled={choices.folkEnabled}
        />
      ))}
      {panel('language', (
        <LanguageSwitchDemo
          activeLanguage={choices.activeLanguage}
          onLanguageChange={(value) => onChoice('activeLanguage', value)}
        />
      ))}
      {panel('voice', (
        <StoryPersonaPicker
          persona={choices.persona}
          artStyle={choices.artStyle}
          onPersonaChange={(value) => onChoice('persona', value)}
          onArtStyleChange={(value) => onChoice('artStyle', value)}
          isPlus={isPlus}
        />
      ))}
      {panel('folk', (
        <FolkTaleToggle
          enabled={choices.folkEnabled}
          onChange={(value) => onChoice('folkEnabled', value)}
          selectedTemplateId={choices.folkTemplateId}
          onTemplateChange={(value) => onChoice('folkTemplateId', value)}
        />
      ))}
    </BookSheet>
  );
}

export default StoryStyleSheet;
