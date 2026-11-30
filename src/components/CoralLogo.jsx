import { BRAND_NAME, BRAND_TAGLINE } from '../constants/brand';

/**
 * Yarn Trails mark — one yarn loop that runs on as a trail of three milestone dots.
 * Master: public/brand/yarntrails-mark.svg. The wordmark stays live text.
 */
function CoralMark({ size = 32, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`coral-logo-mark${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    >
      <path
        className="coral-logo-stroke-yarn"
        d="M7 51 C15 51 21 47 25.5 40.5 C30 34 32.5 27 30.5 21.5 C28.5 16 21.5 15.5 20 21 C18.5 27 25.5 34 34 36 C40 37.5 44.5 35.5 47.5 32"
        strokeWidth="5.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle className="coral-logo-dot" cx="51.8" cy="26.2" r="2.5" />
      <circle className="coral-logo-dot" cx="55.4" cy="19.4" r="3.1" />
      <circle className="coral-logo-dot coral-logo-dot--heart" cx="58.2" cy="11.4" r="3.9" />
    </svg>
  );
}

/**
 * @param {{
 *   variant?: 'mark' | 'lockup',
 *   size?: number,
 *   tagline?: string | null,
 *   className?: string,
 *   label?: string,
 * }} props
 */
function CoralLogo({
  variant = 'lockup',
  size = 32,
  tagline = BRAND_TAGLINE,
  className = '',
  label = BRAND_NAME,
}) {
  if (variant === 'mark') {
    return <CoralMark size={size} className={className} />;
  }

  const [yarnWord, trailsWord] = label.includes(' ')
    ? [label.slice(0, label.indexOf(' ')), label.slice(label.indexOf(' ') + 1)]
    : [label, ''];

  return (
    <span
      className={`coral-logo coral-logo--lockup${className ? ` ${className}` : ''}`}
      role="img"
      aria-label={tagline ? `${label} ${tagline}` : label}
    >
      <CoralMark size={size} />
      <span className="coral-logo-text" aria-hidden="true">
        <span className="coral-logo-wordmark">
          <span className="coral-logo-yarn">{yarnWord}</span>
          {trailsWord ? (
            <>
              {' '}
              <span className="coral-logo-trails">{trailsWord}</span>
            </>
          ) : null}
        </span>
        {tagline ? <span className="coral-logo-tagline">{tagline}</span> : null}
      </span>
    </span>
  );
}

export default CoralLogo;
export { CoralMark };
