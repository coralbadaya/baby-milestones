import '../../styles/yarn.css';

/**
 * One strand of wool along a path, for inside an `<svg>`: a soft shadow on
 * the page, the wool, the twist of its two plies (dark and light beads that
 * alternate along it) and a thin shine.
 *
 * The strand is drawn whole; to draw it out over time, give `mask` the id of a
 * `<mask>` whose path is revealed by dashes. The ply pattern is itself made of
 * dashes, so the reveal cannot be.
 *
 * With no `d`, the paths are left empty for the caller to fill
 * (`setStrandPath` in utils/yarnPath.js), which a thread that follows the page needs.
 */
function YarnStrand({ d, mask, className = '' }) {
  return (
    <g className={`yarn-strand${className ? ` ${className}` : ''}`} mask={mask ? `url(#${mask})` : undefined}>
      <path className="yarn-strand__shadow" d={d} />
      <path className="yarn-strand__wool" d={d} />
      <path className="yarn-strand__ply" d={d} />
      <path className="yarn-strand__ply yarn-strand__ply--light" d={d} />
      <path className="yarn-strand__shine" d={d} />
    </g>
  );
}

export default YarnStrand;
