import { useState } from 'react';
import { getStoryLanguage } from '../../../constants/storyLanguages';
import { getStoryScene } from '../../../data/storyScenes';
import { STORY_PERSONAS } from '../../../utils/storyGeneration';
import BookTabs from '../BookTabs';
import LanguageSwitchDemo from '../LanguageSwitchDemo';
import FolkTaleToggle from '../FolkTaleToggle';
import StoryScenePicker from './StoryScenePicker';
import StoryPersonaPicker from './StoryPersonaPicker';

const ID = 'story-style';

/**
 * How the next story is written: the dream it follows, its language, its
 * tone, or a folk tale, one tab at a time. Each tab shows the choice inside
 * it, so nothing is hidden. Changing these never rewrites a story that
 * already exists.
 */
function StoryStylePanels({ choices, onChoice, isPlus }) {
  const [tab, setTab] = useState(choices.folkEnabled ? 'folk' : 'dream');

  const tabs = [
    { id: 'dream', label: 'Dream', hint: choices.folkEnabled ? 'Folk tale' : getStoryScene(choices.sceneId).title },
    { id: 'language', label: 'Language', hint: getStoryLanguage(choices.activeLanguage).nativeLabel },
    {
      id: 'tone',
      label: 'Tone',
      hint: isPlus ? (STORY_PERSONAS.find((p) => p.id === choices.persona)?.label || 'Gentle narrator').replace(' narrator', '') : 'Plus',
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
    <div className="book-style">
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
      {panel('tone', (
        <StoryPersonaPicker
          persona={choices.persona}
          onPersonaChange={(value) => onChoice('persona', value)}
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
    </div>
  );
}

export default StoryStylePanels;
