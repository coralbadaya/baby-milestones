import { Link } from 'react-router-dom';
import BabyNameField from './BabyNameField';
import BirthDatePicker from './BirthDatePicker';
import Icon from './Icon';
import ImageWithFallback from './ImageWithFallback';
import TrustStrip from './TrustStrip';
import { BRAND_WATERMARK_SRC } from '../constants/brandAssets';
import { HOMEPAGE_COPY } from '../data/homepageCopy';
import { HERO_SIZE, heroSources, pageImages } from '../data/pageImages';
import { ROUTES } from '../routes';
import { interact } from '../utils/haptics';

/** The words in the headline that carry the yarn underline. */
const HEADLINE_MARK = 'your baby.';

/** Feature tags that sit on the photo. Decorative — the jobs list below is the real nav. */
const PHOTO_TAGS = [
  { key: 'month', icon: 'baby', tone: 'peach', label: 'This month', detail: 'A range, not a race' },
  { key: 'essentials', icon: 'shopping-cart', tone: 'mint', label: 'Essentials', detail: 'Shopping, travel, vaccines' },
  { key: 'book', icon: 'books', tone: 'plus', label: 'Baby book', detail: 'Stories and photos' },
];

function Headline({ text }) {
  if (!text.endsWith(HEADLINE_MARK)) return text;
  return (
    <>
      {text.slice(0, -HEADLINE_MARK.length)}
      <span className="td-mark">{HEADLINE_MARK}</span>
    </>
  );
}

/**
 * First-visit hero: one headline, one action (the birth date), then trust.
 */
function WelcomeHero({ birthDate, setBirthDate, babyName = '', setBabyName }) {
  const config = pageImages.home;

  return (
    <section className="td-wrap td-hero td-hero--welcome" aria-labelledby="welcome-hero-title">
      <div className="td-hero__copy">
        <p className="td-chip">
          <span className="td-chip__dot" aria-hidden="true" />
          Free · Newborn to 3 years
        </p>
        <h1 id="welcome-hero-title" className="td-hero__title">
          <Headline text={HOMEPAGE_COPY.h1} />
        </h1>
        <p className="td-hero__sub">{HOMEPAGE_COPY.subtitle}</p>

        <div className="td-start">
          {!babyName.trim() && <BabyNameField onSave={setBabyName} />}
          <p id="welcome-birthdate-label" className="td-start__label">Baby&apos;s birth date</p>
          <BirthDatePicker
            value={birthDate}
            onChange={setBirthDate}
            labelId="welcome-birthdate-label"
            variant="cta"
          />
          <p className="td-start__hint">A name is optional. The date opens this month on this phone.</p>
        </div>

        <Link
          to={ROUTES.signup}
          className="td-link"
          onClick={() => interact('tap', 'light')}
        >
          Create a free account to keep it
          <Icon name="arrow-right" size={18} weight="bold" />
        </Link>

        <TrustStrip className="td-trust" showPrivacyNote />
      </div>

      <div className="td-visual" aria-hidden="true">
        <ImageWithFallback
          className="td-visual__photo"
          imgClassName="td-visual__img"
          src={config.src}
          watermarkSrc={BRAND_WATERMARK_SRC}
          alt=""
          fallbackGradient={config.fallbackGradient}
          loading="eager"
          fetchPriority="high"
          imgStyle={config.objectPosition ? { objectPosition: config.objectPosition } : undefined}
          sources={heroSources(config.src)}
          sizes="(min-width: 960px) 45vw, 100vw"
          width={HERO_SIZE.width}
          height={HERO_SIZE.height}
        />
        {PHOTO_TAGS.map((tag) => (
          <div key={tag.key} className={`td-float td-float--${tag.key}`}>
            <span className={`td-tile td-tile--sm td-tone-${tag.tone}`}>
              <Icon name={tag.icon} size={20} />
            </span>
            <span className="td-float__copy">
              <span className="td-float__label">{tag.label}</span>
              <span className="td-float__detail">{tag.detail}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default WelcomeHero;
