/**
 * The year as twelve dots: filled for a month with a photo or a story, ringed
 * for the month the baby is in. It reads the same at zero as at twelve.
 */
function ProgressDots({ states = [] }) {
  const started = states.filter((state) => state.started).length;
  const label = `${started} of ${states.length} months started`;

  return (
    <div className="book-dots">
      <span className="book-dots__row" role="img" aria-label={label}>
        {states.map((state, index) => (
          <span
            key={state.month}
            className={`book-dots__dot${state.started ? ' book-dots__dot--on' : ''}${state.isCurrent ? ' book-dots__dot--now' : ''}`}
            style={{ '--i': index }}
          />
        ))}
      </span>
      <span className="book-dots__label" aria-hidden="true">{label}</span>
    </div>
  );
}

export default ProgressDots;
