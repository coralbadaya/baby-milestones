import PremiumGate from '../../PremiumGate';
import { PREMIUM_FEATURES } from '../../../constants/premium';
import { STORY_PERSONAS } from '../../../utils/storyGeneration';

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

/** The tone the story is told in. Plus only. */
function StoryPersonaPicker({ persona, onPersonaChange, isPlus }) {
  const content = (
    <div className="book-choice">
      <ChoiceGroup label="Tone" items={STORY_PERSONAS} value={persona} onChange={onPersonaChange} />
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
