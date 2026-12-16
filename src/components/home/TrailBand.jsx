import ImageWithFallback from '../ImageWithFallback';
import { BRAND_WATERMARK_SRC } from '../../constants/brandAssets';
import { FIRSTS } from '../../data/firsts';
import milestones from '../../data/milestones';
import { HERO_SIZE, heroSources, pageImages } from '../../data/pageImages';
import { INDIA_IAP_VACCINES } from '../../data/vaccines/indiaIap';
import { useCountUp } from '../../hooks/useCountUp';
import { useScrollScene } from '../../hooks/useScrollScene';
import useSectionReveal from '../../hooks/useSectionReveal';

/** Counted from the data, so a chip can never drift from what the app holds. */
const FACTS = [
  { key: 'months', count: milestones.length, label: 'months, one page each' },
  { key: 'doses', count: INDIA_IAP_VACCINES.length, label: 'doses on the India schedule' },
  { key: 'firsts', count: FIRSTS.length, label: 'life firsts to keep' },
];

function Fact({ count, label, run }) {
  const shown = useCountUp(count, { run, duration: 1100 });
  return (
    <li className="td-band__fact">
      <strong>{shown}</strong>
      <span>{label}</span>
    </li>
  );
}

/**
 * A wide photograph between sections on the welcome page. The picture and the
 * two halves of the line move at different speeds as it passes.
 */
function TrailBand() {
  const sceneRef = useScrollScene();
  const { ref: factsRef, visible } = useSectionReveal(true);
  const image = pageImages.community;

  return (
    <section className="td-band-wrap" aria-labelledby="td-band-title">
      <div ref={sceneRef} className="td-band">
        <ImageWithFallback
          className="td-band__photo"
          imgClassName="td-band__img"
          src={image.src}
          watermarkSrc={BRAND_WATERMARK_SRC}
          alt={image.alt}
          fallbackGradient={image.fallbackGradient}
          imgStyle={image.objectPosition ? { objectPosition: image.objectPosition } : undefined}
          sources={heroSources(image.src)}
          sizes="(min-width: 1180px) 1120px, 100vw"
          width={HERO_SIZE.width}
          height={HERO_SIZE.height}
        />
        <div className="td-band__fade" aria-hidden="true" />
        <div className="td-band__copy">
          <h2 id="td-band-title" className="td-band__title">
            <span className="td-band__line td-band__line--a">A range,</span>{' '}
            <span className="td-band__line td-band__line--b">not a race.</span>
          </h2>
          <p className="td-band__text">
            Educational guidance sourced from WHO, CDC, AAP, and IAP. Every baby keeps their own time.
          </p>
          <ul ref={factsRef} className="td-band__facts">
            {FACTS.map((fact) => (
              <Fact key={fact.key} count={fact.count} label={fact.label} run={visible} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default TrailBand;
