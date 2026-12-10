/**
 * A special page, drawn small: the layout it makes, filled with the pictures
 * it is given. Decorative: the card beside it says what the page is.
 */
function IdeaPreview({ layout = 'quad', pictures = [], sample = false, className = '' }) {
  const img = (index, extra = '') => {
    const picture = pictures[index];
    return (
      <span className={`idea-preview__photo${extra ? ` ${extra}` : ''}`}>
        {picture && <img src={picture.src} alt="" loading="lazy" decoding="async" />}
      </span>
    );
  };

  return (
    <span className={`idea-preview idea-preview--${layout}${className ? ` ${className}` : ''}`} aria-hidden="true">
      {layout === 'series' && pictures.map((picture, index) => (
        <span key={index} className="idea-preview__cell">
          {img(index)}
          <span className="idea-preview__label">{picture.label}</span>
        </span>
      ))}

      {layout === 'quad' && [0, 1, 2, 3].map((index) => <span key={index}>{img(index)}</span>)}

      {layout === 'night' && [0, 1, 2, 3, 4, 5].map((index) => <span key={index}>{img(index)}</span>)}

      {layout === 'trio' && (
        <>
          {img(0, 'idea-preview__photo--lead')}
          {img(1)}
          {img(2)}
        </>
      )}

      {layout === 'pair' && (
        <>
          <span className="idea-preview__cell">{img(0)}<span className="idea-preview__label">Then</span></span>
          <span className="idea-preview__cell">{img(1)}<span className="idea-preview__label">Now</span></span>
        </>
      )}

      {layout === 'feature' && (
        <>
          {img(0)}
          <span className="idea-preview__ribbon">Our first festival</span>
        </>
      )}

      {layout === 'alphabet' && (
        <>
          <span className="idea-preview__letter">A</span>
          {img(0)}
        </>
      )}

      {layout === 'orbit' && (
        <>
          <svg className="idea-preview__lines" viewBox="0 0 100 75" preserveAspectRatio="none">
            <path d="M50 38 L18 18 M50 38 L82 16 M50 38 L80 60 M18 18 L82 16" />
          </svg>
          {img(0, 'idea-preview__photo--centre')}
          {img(1, 'idea-preview__photo--a')}
          {img(2, 'idea-preview__photo--b')}
          {img(3, 'idea-preview__photo--c')}
        </>
      )}

      {layout === 'chart' && (
        <>
          <svg className="idea-preview__chart" viewBox="0 0 100 60" preserveAspectRatio="none">
            <path className="idea-preview__grid" d="M0 15 H100 M0 30 H100 M0 45 H100" />
            <path className="idea-preview__curve" d="M4 52 C 22 44, 34 30, 52 24 S 84 12, 96 8" />
            <circle cx="4" cy="52" r="2.4" />
            <circle cx="52" cy="24" r="2.4" />
            <circle cx="96" cy="8" r="2.4" />
          </svg>
          {img(0, 'idea-preview__photo--badge')}
        </>
      )}

      {layout === 'letter' && (
        <span className="idea-preview__envelope">
          <span className="idea-preview__flap" />
          <span className="idea-preview__seal">18</span>
        </span>
      )}

      {sample && <span className="idea-preview__sample">Sample</span>}
    </span>
  );
}

export default IdeaPreview;
