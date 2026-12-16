import { Link } from 'react-router-dom';
import Icon from './Icon';
import ImageWithFallback from './ImageWithFallback';
import Reveal from './home/Reveal';
import { HOME_JOBS, HOMEPAGE_COPY } from '../data/homepageCopy';
import { journeyStillSmall } from '../data/journeyMonthImages';
import { heroSources, pageImages } from '../data/pageImages';
import { ROUTES } from '../routes';
import { interact } from '../utils/haptics';

/** The picture each job wears on the welcome page. */
const JOB_PICTURES = {
  [ROUTES.baby]: pageImages.baby,
  [ROUTES.essentials]: pageImages.essentials,
  [ROUTES.momCare]: pageImages.momCare,
  [ROUTES.babyBook]: { src: journeyStillSmall(12), objectPosition: '50% 40%' },
  [ROUTES.guides]: pageImages.community,
};

/**
 * One tap from Today to each parent job.
 * First visit: five picture cards, swiped sideways on a phone.
 * `compact` is the returning-visit row: icon and label only.
 */
function HomeJobs({ compact = false }) {
  if (compact) {
    return (
      <nav className="td-wrap td-jobs td-jobs--compact" aria-label="What Yarn Trails does">
        <ul className="td-jobs__list">
          {HOME_JOBS.map((job) => (
            <li key={job.to}>
              <Link to={job.to} className={`td-job td-tone-${job.tone}`} onClick={() => interact('tap', 'light')}>
                <span className={`td-tile td-tone-${job.tone}`}>
                  <Icon name={job.icon} size={24} />
                </span>
                <span className="td-job__copy">
                  <span className="td-job__label">{job.label}</span>
                  <span className="td-job__detail">{job.detail}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <nav className="td-wrap td-jobs td-jobs--pictures" aria-label="What Yarn Trails does">
      <Reveal as="p" className="td-jobs__lead">{HOMEPAGE_COPY.purpose}</Reveal>
      <ul className="td-jobs__list">
        {HOME_JOBS.map((job, index) => {
          const picture = JOB_PICTURES[job.to];
          return (
            <Reveal as="li" key={job.to} index={Math.min(index, 3)}>
              <Link
                to={job.to}
                className={`td-jobcard td-tone-${job.tone}`}
                data-tilt
                onClick={() => interact('tap', 'light')}
              >
                {picture && (
                  <ImageWithFallback
                    className="td-jobcard__photo"
                    imgClassName="td-jobcard__img"
                    src={picture.src}
                    alt=""
                    fallbackGradient={picture.fallbackGradient}
                    imgStyle={picture.objectPosition ? { objectPosition: picture.objectPosition } : undefined}
                    sources={heroSources(picture.src)}
                    sizes="(min-width: 960px) 40vw, 80vw"
                    width={640}
                    height={480}
                  />
                )}
                <span className="td-jobcard__plate">
                  <span className={`td-tile td-tone-${job.tone}`}>
                    <Icon name={job.icon} size={24} />
                  </span>
                  <span className="td-job__copy">
                    <span className="td-job__label">{job.label}</span>
                    <span className="td-job__detail">{job.detail}</span>
                  </span>
                  <span className="td-jobcard__go" aria-hidden="true">
                    <Icon name="arrow-right" size={16} weight="bold" />
                  </span>
                </span>
              </Link>
            </Reveal>
          );
        })}
      </ul>
    </nav>
  );
}

export default HomeJobs;
