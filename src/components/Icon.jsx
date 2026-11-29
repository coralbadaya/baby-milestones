import { resolvePhosphorIcon } from '../utils/phosphorIconMap';

const BRAND_ICON_NAMES = new Set([
  'youtube',
  'instagram',
  'tiktok',
  'pinterest',
  'facebook',
  'whatsapp',
  'x',
]);

/** Arrows, carets and ticks are strokes only — a tint turns them into blobs. */
const LINE_ICON_NAMES = new Set([
  'arrow-right',
  'caret-left',
  'caret-right',
  'caret-down',
  'plus',
  'check',
  'check-mark',
  'close',
]);

/**
 * Phosphor icons. Default is duotone — a solid outline with a soft tinted
 * fill — so icons hold their shape on a phone. Small glyphs (under 16px)
 * drop to bold, where a tint would only blur them.
 * Brand/social logos use fill weight for legibility at small sizes.
 * @param {{ name: string, size?: number, className?: string, label?: string, weight?: 'thin'|'light'|'regular'|'bold'|'fill'|'duotone' }} props
 */
function Icon({ name, size = 20, className = '', label, weight }) {
  const PhosphorIcon = resolvePhosphorIcon(name);
  if (!PhosphorIcon) return null;

  const defaultWeight = size < 16 || LINE_ICON_NAMES.has(name) ? 'bold' : 'duotone';
  const resolvedWeight = weight ?? (BRAND_ICON_NAMES.has(name) ? 'fill' : defaultWeight);

  return (
    <PhosphorIcon
      size={size}
      weight={resolvedWeight}
      className={`app-icon${className ? ` ${className}` : ''}`}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      color="currentColor"
    />
  );
}

export default Icon;
