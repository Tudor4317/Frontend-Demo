import cx from './cx';

/**
 * A small status badge — quiet colour, uppercase tracking, hairline border.
 */
export default function Badge({ children, variant = 'default', className }) {
  const variants = {
    default: 'border-neutral-200 bg-neutral-100/80 text-neutral-600',
    success: 'border-primary-200 bg-primary-50 text-primary-700',
    warning: 'border-accent-200 bg-accent-50 text-accent-800',
    error: 'border-red-200 bg-red-50 text-red-700',
    info: 'border-primary-200 bg-white text-primary-700',
  };

  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide',
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
