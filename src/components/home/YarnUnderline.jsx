/**
 * Words with the coral yarn drawn under them. The thread that runs down
 * Today (YarnTrail) starts from the end of this line.
 */
/* The line ends almost level, so the thread can carry straight on from it. */
const WAVE = 'M3 11 C 32 3 52 15 82 9 S 136 3 164 10 S 200 12 217 9';

function YarnUnderline({ children }) {
  return (
    <span className="td-mark" data-trail-start>
      {children}
      <svg viewBox="0 0 220 18" preserveAspectRatio="none" aria-hidden="true">
        <path className="td-mark__main" d={WAVE} />
        <path className="td-mark__shine" d={WAVE} />
      </svg>
    </span>
  );
}

export default YarnUnderline;
