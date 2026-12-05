import cx from './cx';

/**
 * A minimal, accessible icon-button wrapper.
 * Passes through to a <button> so it gets the same focus styles.
 */
export default function IconButton({
  icon: Icon,
  label,
  className,
  size = 'md',
  ...rest
}) {
  const sizes = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-10 w-10',
  };

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cx(
        'inline-flex items-center justify-center rounded-md text-neutral-600 hover:bg-neutral-100 hover:text-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400',
        sizes[size],
        className,
      )}
      {...rest}
    >
      {Icon && <Icon className="h-5 w-5" />}
    </button>
  );
}
