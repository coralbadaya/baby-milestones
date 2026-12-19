import { useLayoutEffect, useMemo, useRef } from 'react';
import { strandWidth, twistPath } from '../../utils/yarnPath';
import '../../styles/yarn.css';

/**
 * One strand of wool along a path, for inside an `<svg>`. Back to front: its
 * shadow on the page, a rim of loose fibre, the dark between the plies, the
 * plies themselves (short slanted strokes, `twistPath`), the light on each
 * ply, and a thin shine.
 *
 * The strand is drawn whole; to draw it out over time, give `mask` the id of a
 * `<mask>` whose path is revealed by dashes.
 *
 * With no `d`, the paths are left empty for the caller to fill
 * (`setStrandPath` in utils/yarnPath.js), which a thread that follows the page needs.
 */
function YarnStrand({ d, mask, className = '' }) {
  const ref = useRef(null);
  // Before the page is measured: the twist for a picture that is not stretched.
  const twist = useMemo(() => (d ? twistPath(d) : undefined), [d]);

  // A fixed path can sit in a stretched picture (the headline's underline), so
  // the twist is worked out again for the size it is shown at.
  useLayoutEffect(() => {
    const strand = ref.current;
    const svg = strand?.ownerSVGElement;
    if (!d || !svg) return undefined;
    const fit = () => {
      const view = svg.viewBox?.baseVal;
      const sx = view?.width && svg.clientWidth ? svg.clientWidth / view.width : 1;
      const sy = view?.height && svg.clientHeight ? svg.clientHeight / view.height : 1;
      const fitted = twistPath(d, { width: strandWidth(strand), sx, sy });
      strand.querySelectorAll('[data-twist]').forEach((path) => path.setAttribute('d', fitted));
    };
    fit();
    if (typeof ResizeObserver !== 'function') return undefined;
    const sizes = new ResizeObserver(fit);
    sizes.observe(svg);
    return () => sizes.disconnect();
  }, [d]);

  return (
    <g ref={ref} className={`yarn-strand${className ? ` ${className}` : ''}`} mask={mask ? `url(#${mask})` : undefined}>
      <path className="yarn-strand__shadow" d={d} />
      <path className="yarn-strand__fuzz" d={d} />
      <path className="yarn-strand__core" d={d} />
      <path className="yarn-strand__ply" data-twist="" d={twist} />
      <path className="yarn-strand__ply yarn-strand__ply--light" data-twist="" d={twist} />
      <path className="yarn-strand__shine" d={d} />
    </g>
  );
}

export default YarnStrand;
