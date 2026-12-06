import { useState } from 'react';
import { STORY_LANGUAGES } from '../../constants/storyLanguages';

function LanguageSwitchDemo({
  activeLanguage,
  onLanguageChange,
}) {
  const [showAllLanguages, setShowAllLanguages] = useState(false);
  const visibleLanguages = showAllLanguages ? STORY_LANGUAGES : STORY_LANGUAGES.slice(0, 6);
  const hiddenCount = STORY_LANGUAGES.length - 6;

  return (
    <section className="baby-book-studio__section" aria-labelledby="story-lang-heading">
      <h3 id="story-lang-heading" className="baby-book-studio__section-title">Language</h3>
      <p className="baby-book-section-sub baby-book-studio__section-sub">
        The language this story is written in.
      </p>

      <div className="baby-book-pill-row" role="tablist" aria-label="Story language">
        {visibleLanguages.map((lang) => (
          <button
            key={lang.code}
            type="button"
            role="tab"
            aria-selected={activeLanguage === lang.code}
            className={`baby-book-pill${activeLanguage === lang.code ? ' baby-book-pill--active' : ''}`}
            onClick={() => onLanguageChange(lang.code)}
          >
            {lang.nativeLabel}
          </button>
        ))}
      </div>

      {hiddenCount > 0 && (
        <button
          type="button"
          className="baby-book-studio__link baby-book-lang-expand"
          onClick={() => setShowAllLanguages((v) => !v)}
        >
          {showAllLanguages ? 'Show fewer languages' : `Show all ${STORY_LANGUAGES.length} languages`}
        </button>
      )}
    </section>
  );
}

export default LanguageSwitchDemo;
