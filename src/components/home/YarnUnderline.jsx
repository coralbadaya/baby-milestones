/**
 * Words with the coral yarn drawn under them. The thread that runs down
 * Today (YarnTrail) starts from the end of this line.
 */
function YarnUnderline({ children }) {
  return (
    <span className="td-mark" data-trail-start>
      {children}
      <svg viewBox="0 0 220 18" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength="1" d="M3 11 C 32 3 52 15 82 9 S 136 3 164 10 S 204 13 217 6" />
      </svg>
    </span>
  );
}

export default YarnUnderline;
