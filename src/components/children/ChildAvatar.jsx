import Icon from '../Icon';
import { childInitials } from '../../utils/children';

/**
 * A child's disc: their initials on their colour, or a baby glyph before they have a name.
 * @param {{ name?: string, accent?: string, size?: 'sm' | 'md' | 'lg', className?: string }} props
 */
function ChildAvatar({ name, accent = 'peach', size = 'md', className = '' }) {
  const initials = childInitials(name);
  return (
    <span
      className={`kid-avatar kid-avatar--${size} kid-accent--${accent}${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    >
      {initials || <Icon name="baby" size={size === 'lg' ? 28 : size === 'sm' ? 15 : 18} />}
    </span>
  );
}

export default ChildAvatar;
