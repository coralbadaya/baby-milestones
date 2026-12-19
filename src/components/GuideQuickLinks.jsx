import { Link } from 'react-router-dom';
import { ROUTES } from '../routes';

/**
 * @param {{ guide: import('../data/guidesBase.js').Guide & { productLinks?: { to: string, label: string }[] } }} props
 */
function GuideQuickLinks({ guide }) {
  const links = [...(guide.productLinks || [])];

  if (guide.milestoneMonth) {
    links.unshift(
      { to: ROUTES.month(guide.milestoneMonth), label: `Month ${guide.milestoneMonth} tracker` },
      { to: ROUTES.momCare, label: 'Postpartum care' },
      { to: ROUTES.sources, label: 'Sources & citations' },
    );
  }

  if (links.length === 0) return null;

  const seen = new Set();
  const unique = links.filter((item) => {
    if (seen.has(item.to)) return false;
    seen.add(item.to);
    return true;
  });

  return (
    <nav aria-label="Related Yarn Trails pages">
      <ul className="guide-quick-links">
        {unique.map((item) => (
          <li key={item.to}>
            <Link to={item.to}>{item.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default GuideQuickLinks;