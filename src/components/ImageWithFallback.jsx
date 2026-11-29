import { useEffect, useState } from 'react';
import { BRAND_WATERMARK_ALT, BRAND_WATERMARK_SRC } from '../constants/brandAssets';

/**
 * Image with Yarn Trails watermark fallback when primary src is missing or fails.
 * @param {{
 *   src?: string,
 *   watermarkSrc?: string,
 *   alt: string,
 *   fallbackGradient?: string,
 *   placeholderColor?: string,
 *   className?: string,
 *   imgClassName?: string,
 *   loading?: 'lazy' | 'eager',
 *   decoding?: 'async' | 'sync' | 'auto',
 *   fetchPriority?: 'high' | 'low' | 'auto',
 *   style?: import('react').CSSProperties,
 *   imgStyle?: import('react').CSSProperties,
 *   onError?: () => void,
 *   sources?: { type: string, srcSet: string }[], // modern formats tried before `src`
 *   sizes?: string,
 *   width?: number,   // intrinsic size, so the browser reserves space (no layout shift)
 *   height?: number,
 * }} props
 */
function ImageWithFallback({
  src,
  watermarkSrc = BRAND_WATERMARK_SRC,
  alt,
  fallbackGradient = 'linear-gradient(145deg, #E4E9E4 0%, #F3F5F2 100%)',
  placeholderColor,
  className,
  imgClassName,
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  style,
  imgStyle,
  onError,
  sources = [],
  sizes,
  width,
  height,
}) {
  const initialStage = src ? 'primary' : (watermarkSrc ? 'watermark' : 'gradient');
  const [stage, setStage] = useState(initialStage);

  useEffect(() => {
    setStage(src ? 'primary' : (watermarkSrc ? 'watermark' : 'gradient'));
  }, [src, watermarkSrc]);

  const activeSrc = stage === 'primary' ? src : stage === 'watermark' ? watermarkSrc : null;
  // alt="" marks a decorative image: keep it empty rather than naming the placeholder.
  const resolvedAlt = alt === '' ? '' : (alt || BRAND_WATERMARK_ALT);

  const containerStyle = {
    ...style,
    ...(activeSrc
      ? { backgroundColor: placeholderColor || undefined }
      : { background: fallbackGradient }),
  };

  if (!activeSrc) {
    return <div className={className} style={containerStyle} aria-hidden="true" />;
  }

  const img = (
      <img
        className={imgClassName}
        src={activeSrc}
        alt={resolvedAlt}
        loading={loading}
        decoding={decoding}
        fetchPriority={fetchPriority}
        sizes={stage === 'primary' && sources.length ? sizes : undefined}
        width={width}
        height={height}
        style={imgStyle}
        onError={() => {
          if (stage === 'primary' && watermarkSrc) {
            setStage('watermark');
          } else {
            setStage('gradient');
            onError?.();
          }
        }}
      />
  );

  return (
    <div className={className} style={containerStyle}>
      {stage === 'primary' && sources.length ? (
        <picture>
          {sources.map((source) => (
            <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={sizes} />
          ))}
          {img}
        </picture>
      ) : img}
    </div>
  );
}

export default ImageWithFallback;
