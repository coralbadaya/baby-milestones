import { useEffect, useState } from 'react';
import Icon from '../Icon';
import ImageWithFallback from '../ImageWithFallback';
import { BRAND_WATERMARK_SRC } from '../../constants/brandAssets';
import { HOME_HERO_SIZES } from '../../data/homepageCopy';
import { HERO_SIZE, heroSources, pageImages } from '../../data/pageImages';
import { useScrollScene } from '../../hooks/useScrollScene';
import { interact } from '../../utils/haptics';
import { prefersReducedMotion } from '../../utils/viewTransition';

/** The first scene is the page's largest picture, so it must stay first. */
const SCENES = [
  { key: 'month', icon: 'baby', label: 'This month', image: pageImages.home },
  { key: 'care', icon: 'heart', label: 'My Care', image: pageImages.momCare },
  { key: 'essentials', icon: 'shopping-cart', label: 'Essentials', image: pageImages.essentials },
  { key: 'album', icon: 'books', label: 'Album', image: pageImages.baby },
];

const HEADER_HEIGHT = 56;

/**
 * The welcome banner's pictures: four scenes that take turns, a pill for
 * each, and a pause button. Only the first picture loads with the page; each
 * of the others is fetched just before its turn.
 *
 * The pictures change by themselves unless the person asks for less motion,
 * presses pause, points at the banner, or scrolls it off screen.
 */
function HeroScenes() {
  const [active, setActive] = useState(0);
  const [inPage, setInPage] = useState([0]);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [auto] = useState(() => !prefersReducedMotion());

  const rootRef = useScrollScene((progress, rect, viewport, element) => {
    element.style.setProperty('--off', Math.max(0, HEADER_HEIGHT - rect.top).toFixed(1));
  });

  const show = (index) => {
    const next = (index + SCENES.length) % SCENES.length;
    const after = (next + 1) % SCENES.length;
    setActive(next);
    setInPage((list) => [...new Set([...list, next, after])]);
  };

  // Fetch the second picture once the page has settled.
  useEffect(() => {
    if (!auto) return undefined;
    const timer = setTimeout(() => setInPage((list) => (list.includes(1) ? list : [...list, 1])), 2600);
    return () => clearTimeout(timer);
  }, [auto]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(root);
    return () => observer.disconnect();
  }, [rootRef]);

  const onPointerMove = (event) => {
    if (!auto || event.pointerType !== 'mouse') return;
    const root = event.currentTarget;
    const box = root.getBoundingClientRect();
    root.style.setProperty('--px', (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
    root.style.setProperty('--py', (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
  };

  const running = auto && !paused && !held && onScreen;

  return (
    <div
      ref={rootRef}
      className={`td-scenes${running ? '' : ' is-paused'}${auto ? '' : ' is-still'}`}
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHeld(true); }}
      onPointerLeave={() => setHeld(false)}
      onPointerMove={onPointerMove}
    >
      <div className="td-scenes__stage" aria-hidden="true">
        {SCENES.map((scene, index) => (inPage.includes(index) ? (
          <ImageWithFallback
            key={scene.key}
            className={`td-scene${index === active ? ' is-on' : ''}`}
            imgClassName="td-scene__img"
            src={scene.image.src}
            watermarkSrc={BRAND_WATERMARK_SRC}
            alt=""
            fallbackGradient={scene.image.fallbackGradient}
            loading={index === 0 ? 'eager' : 'lazy'}
            fetchPriority={index === 0 ? 'high' : undefined}
            imgStyle={scene.image.objectPosition ? { objectPosition: scene.image.objectPosition } : undefined}
            sources={heroSources(scene.image.src)}
            sizes={HOME_HERO_SIZES}
            width={HERO_SIZE.width}
            height={HERO_SIZE.height}
          />
        ) : null))}
      </div>
      <div className="td-scenes__fade" aria-hidden="true" />
      <div className="td-scenes__pills" role="group" aria-label="Pictures of what Yarn Trails covers">
        {SCENES.map((scene, index) => (
          <button
            key={scene.key}
            type="button"
            className={`td-pill${index === active ? ' is-on' : ''}`}
            aria-pressed={index === active}
            aria-label={`Show the ${scene.label} picture`}
            onClick={() => { interact('tap', 'selection'); show(index); }}
          >
            <Icon name={scene.icon} size={20} />
            <span className="td-pill__label">{scene.label}</span>
            <span
              className="td-pill__bar"
              aria-hidden="true"
              onAnimationEnd={() => { if (auto && index === active) show(index + 1); }}
            />
          </button>
        ))}
        {auto && (
          <button
            type="button"
            className="td-pill td-pill--control"
            aria-label={paused ? 'Play the pictures' : 'Pause the pictures'}
            onClick={() => { interact('tap', 'light'); setPaused((value) => !value); }}
          >
            <Icon name={paused ? 'play' : 'pause'} size={16} weight="fill" />
          </button>
        )}
      </div>
    </div>
  );
}

export default HeroScenes;
