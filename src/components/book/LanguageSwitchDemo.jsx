import { STORY_LANGUAGES } from '../../constants/storyLanguages';

/** Every story language at once, as a grid: no "show more" to find your own. */
function LanguageSwitchDemo({ activeLanguage, onLanguageChange }) {
  return (
    <div className="book-choice">
      <p className="book-choice__lead">The language this story is written in.</p>
      <div className="book-chip-grid book-chip-grid--3" role="radiogroup" aria-label="Story language">
        {STORY_LANGUAGES.map((lang) => {
          const on = activeLanguage === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              role="radio"
              aria-checked={on}
              lang={lang.code}
              className={`book-chip${on ? ' book-chip--on' : ''}`}
              onClick={() => onLanguageChange(lang.code)}
            >
              <span className="book-chip__main">{lang.nativeLabel}</span>
              {lang.nativeLabel !== lang.label && <span className="book-chip__sub" lang="en">{lang.label}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default LanguageSwitchDemo;
