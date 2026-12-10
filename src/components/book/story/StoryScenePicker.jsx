import Icon from '../../Icon';
import { STORY_SCENES } from '../../../data/storyScenes';

/** The dream the story follows: four small cards, two by two. */
function StoryScenePicker({ sceneId, onSceneChange, disabled = false }) {
  return (
    <div className="book-choice">
      <p className="book-choice__lead">
        {disabled ? 'A folk tale is on, so it sets the story. Turn it off to pick a dream.' : 'Who will they become? The dream this story follows.'}
      </p>
      <div className="book-scene-grid" role="radiogroup" aria-label="The dream this story follows">
        {STORY_SCENES.map((scene) => {
          const on = sceneId === scene.id;
          return (
            <button
              key={scene.id}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={disabled}
              className={`book-scene${on ? ' book-scene--on' : ''}`}
              onClick={() => onSceneChange(scene.id)}
            >
              <span className={`baby-book-tile baby-book-tile--${scene.tone}`} aria-hidden="true">
                <Icon name={scene.icon} size={20} />
              </span>
              <span className="book-scene__copy">
                <strong>{scene.title}</strong>
                <span>{scene.sub}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default StoryScenePicker;
