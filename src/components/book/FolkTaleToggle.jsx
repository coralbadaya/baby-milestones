import { FOLK_TALE_TEMPLATES } from '../../data/folkTaleTemplates';
import { getFolkBeatLabels } from '../../utils/storyGeneration';

const TEMPLATE_DESCRIPTIONS = {
  moonJourney: 'A gentle night journey toward the moon — wonder without fear.',
  braveLittleOne: 'Small courage, kind helpers, and a celebration at home.',
  riverCrossing: 'Stepping stones, a patient river, and friends on the other side.',
  starGift: 'Twilight whispers and a gift that glows until morning.',
  sleepingForest: 'When the forest rests, dreams carry the sweetest lullaby.',
};

/** A switch, then, when it is on, the tale to tell and how it goes. */
function FolkTaleToggle({ enabled, onChange, selectedTemplateId, onTemplateChange }) {
  const selected = FOLK_TALE_TEMPLATES.find((t) => t.id === selectedTemplateId);
  const beatLabels = selected ? getFolkBeatLabels(selected.beatStructure) : [];

  return (
    <div className="book-choice">
      <label className="baby-book-toggle book-choice__switch">
        <input type="checkbox" checked={enabled} onChange={(e) => onChange(e.target.checked)} />
        <span>
          <strong>Tell it as a folk tale</strong>
          <span className="book-choice__caption">
            An original Yarn Trails story, inspired by folk traditions worldwide.
          </span>
        </span>
      </label>

      {enabled && (
        <>
          <div className="book-chip-grid book-chip-grid--2" role="radiogroup" aria-label="Folk tale">
            {FOLK_TALE_TEMPLATES.map((t) => {
              const on = selectedTemplateId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className={`book-chip book-chip--left${on ? ' book-chip--on' : ''}`}
                  onClick={() => onTemplateChange(t.id)}
                >
                  <span className="book-chip__main">{t.title}</span>
                </button>
              );
            })}
          </div>

          {selected && (
            <div className="book-choice__detail">
              <p>{TEMPLATE_DESCRIPTIONS[selected.id] || 'An original story shaped by timeless story beats.'}</p>
              {beatLabels.length > 0 && (
                <ol className="book-beats" aria-label="How it goes">
                  {beatLabels.map((label) => <li key={label}>{label}</li>)}
                </ol>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default FolkTaleToggle;
