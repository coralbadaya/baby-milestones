import { Link } from 'react-router-dom';
import Icon from './Icon';
import { HOME_JOBS, HOMEPAGE_COPY, homePlusLine } from '../data/homepageCopy';
import { interact } from '../utils/haptics';

/**
 * One tap from Today to each parent job.
 * `compact` is the returning-visit row: icon and label only.
 */
function HomeJobs({ compact = false, isPlus = false }) {
  return (
    <nav
      className={`td-wrap td-jobs${compact ? ' td-jobs--compact' : ''}`}
      aria-label="What Yarn Trails does"
    >
      {!compact && <p className="td-jobs__lead">{HOMEPAGE_COPY.purpose}</p>}
      <ul className="td-jobs__list">
        {HOME_JOBS.map((job) => (
          <li key={job.to}>
            <Link
              to={job.to}
              className="td-job"
              onClick={() => interact('tap', 'light')}
            >
              <span className={`td-tile td-tone-${job.tone}`}>
                <Icon name={job.icon} size={compact ? 24 : 26} />
              </span>
              <span className="td-job__copy">
                <span className="td-job__label">{job.label}</span>
                <span className="td-job__detail">{job.detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="td-jobs__plus">{homePlusLine(isPlus)}</p>
    </nav>
  );
}

export default HomeJobs;
