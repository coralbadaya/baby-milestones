import { useEffect } from 'react';
import { BRAND_WATERMARK_SRC } from '../constants/brandAssets';
import { HERO_SIZE, heroSources, pageImages } from '../data/pageImages';
import ImageWithFallback from './ImageWithFallback';
import YarnUnderline from './home/YarnUnderline';
import useScrollScene from '../hooks/useScrollScene';

const PRELOAD_ID = 'page-hero-preload';

/** A page's title with the yarn drawn under its last word. */
function MarkedTitle({ title }) {
  if (typeof title !== 'string') return title;
  const text = title.trim();
  const cut = text.lastIndexOf(' ');
  if (cut < 0) return <YarnUnderline>{text}</YarnUnderline>;
  return (
    <>
      {text.slice(0, cut + 1)}
      <YarnUnderline>{text.slice(cut + 1)}</YarnUnderline>
    </>
  );
}

function PageHero({
  imageKey,
  eyebrow,
  title,
  subtitle,
  children,
  size = 'lg',
  overlay = 'dark',
  // Heroes sit at the top of the page, so they load first unless a page says otherwise.
  eager = true,
  layout = 'stack',
  imagePosition = 'right',
  className = '',
}) {
  const config = pageImages[imageKey] || pageImages.home;
  const isSplit = layout === 'split';
  // Split heroes show the photo in roughly half the width on wide screens.
  const heroSizes = isSplit ? '(min-width: 960px) 50vw, 100vw' : '100vw';
  // The photograph drifts a little inside its frame as the page scrolls.
  const sceneRef = useScrollScene();

  useEffect(() => {
    if (!eager || !config.src) return undefined;

    let link = document.getElementById(PRELOAD_ID);
    if (!link) {
      link = document.createElement('link');
      link.id = PRELOAD_ID;
      link.rel = 'preload';
      link.as = 'image';
      document.head.appendChild(link);
    }
    // Preload the same file the <picture> will pick (AVIF in every current browser).
    const avif = heroSources(config.src).find((source) => source.type === 'image/avif');
    if (avif) {
      link.removeAttribute('href');
      link.setAttribute('imagesrcset', avif.srcSet);
      link.setAttribute('imagesizes', heroSizes);
      link.type = 'image/avif';
    } else {
      link.removeAttribute('imagesrcset');
      link.removeAttribute('imagesizes');
      link.removeAttribute('type');
      link.href = config.src;
    }

    return () => {
      link?.remove();
    };
  }, [eager, config.src, heroSizes]);

  const imageEl = (
    <ImageWithFallback
      className="page-hero__image-wrap"
      imgClassName="page-hero__image"
      src={config.src}
      watermarkSrc={BRAND_WATERMARK_SRC}
      alt={config.alt || ''}
      fallbackGradient={config.fallbackGradient}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      imgStyle={config.objectPosition ? { objectPosition: config.objectPosition } : undefined}
      sources={heroSources(config.src)}
      sizes={heroSizes}
      width={HERO_SIZE.width}
      height={HERO_SIZE.height}
    />
  );

  const content = (
    <div className="page-hero__content">
      {eyebrow && <p className="page-hero__eyebrow">{eyebrow}</p>}
      {title && <h1 className="page-hero__title font-display"><MarkedTitle title={title} /></h1>}
      {subtitle && <p className="page-hero__subtitle">{subtitle}</p>}
      {children && <div className="page-hero__slot">{children}</div>}
    </div>
  );

  if (isSplit) {
    return (
      <section
        ref={sceneRef}
        className={`page-hero page-hero--split page-hero--${size} page-hero--overlay-${overlay} page-hero--image-${imagePosition} ${className}`.trim()}
      >
        <div className="page-hero__split">
          <div className="page-hero__split-copy">
            {content}
          </div>
          <div className="page-hero__split-media" data-tilt>
            {imageEl}
            <div className="page-hero__scrim page-hero__scrim--split" aria-hidden="true" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`page-hero page-hero--${size} page-hero--overlay-${overlay} ${className}`.trim()}>
      {imageEl}
      <div className="page-hero__scrim" aria-hidden="true" />
      {content}
    </section>
  );
}

export default PageHero;
