import useSectionReveal from '../../hooks/useSectionReveal';

/**
 * Rises into place the first time it scrolls into view. `index` staggers
 * siblings. Keep it off anything on the first screen: that should be there
 * from the first frame.
 */
function Reveal({ as: Tag = 'div', className = '', index = 0, style, children, ...rest }) {
  const { ref, visible } = useSectionReveal(true);
  return (
    <Tag
      ref={ref}
      className={`td-rv${visible ? ' is-in' : ''}${className ? ` ${className}` : ''}`}
      style={index ? { ...style, '--i': index } : style}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export default Reveal;
