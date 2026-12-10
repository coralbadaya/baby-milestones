import PremiumGate from '../../PremiumGate';
import { PREMIUM_FEATURES } from '../../../constants/premium';
import { STORY_ART_STYLES, STORY_PERSONAS } from '../../../utils/storyGeneration';

function ChoiceGroup({ label, items, value, onChange }) {
  return (
    <div className="book-choice__group">
      <p className="book-choice__label" id={`book-choice-${label}`}>{label}</p>
      <div className="book-chip-grid book-chip-grid--2" role="radiogroup" aria-labelledby={`book-choice-${label}`}>
        {items.map((item) => {
          const on = value === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={on}
              className={`book-chip book-chip--left${on ? ' book-chip--on' : ''}`}
              onClick={() => onChange(item.id)}
            >
              <span className="book-chip__main">{item.label}</span>
              <span className="book-chip__sub">{item.desc}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Who tells the story and how it is drawn. Plus only. */
function StoryPersonaPicker({ persona, artStyle, onPersonaChange, onArtStyleChange, isPlus }) {
  const content = (
    <div className="book-choice">
      <ChoiceGroup label="Narrator" items={STORY_PERSONAS} value={persona} onChange={onPersonaChange} />
      <ChoiceGroup label="Art style" items={STORY_ART_STYLES} value={artStyle} onChange={onArtStyleChange} />
    </div>
  );

  if (isPlus) return content;

  return (
    <PremiumGate feature={PREMIUM_FEATURES.aiStory} compact>
      {content}
    </PremiumGate>
  );
}

export default StoryPersonaPicker;
