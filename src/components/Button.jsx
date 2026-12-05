import cx from './cx';

/**
 * Button — one green action language across the app.
 *
 * Variants:
 *  - primary   (solid forest green)  — main actions
 *  - secondary (paper outline)       — alternatives
 *  - danger    (muted clay red)      — destructive actions
 *  - ghost     (transparent)         — subtle / icon-only
 *
 * Sizes: sm | md | lg
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconOnly = false,
  className,
  disabled,
  loading = false,
  onClick,
  type = 'button',
  ...rest
}) {
  const base =
    'group relative inline-flex select-none items-center justify-center gap-2 overflow-hidden rounded-xl font-medium tracking-tight transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600/40 focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:pointer-events-none';

  const variants = {
    primary:
      'bg-primary-800 text-primary-50 shadow-[0_1px_2px_rgba(18,32,22,0.25),inset_0_1px_0_rgba(255,255,255,0.14)] hover:bg-primary-700 hover:shadow-[0_10px_24px_-12px_rgba(18,32,22,0.6),inset_0_1px_0_rgba(255,255,255,0.16)] active:translate-y-px disabled:bg-neutral-200 disabled:text-neutral-500 disabled:shadow-none',
    secondary:
      'border border-neutral-300/80 bg-white/80 text-neutral-700 shadow-sm backdrop-blur hover:border-neutral-400/80 hover:bg-white hover:text-neutral-900 active:translate-y-px disabled:border-neutral-200 disabled:bg-neutral-100 disabled:text-neutral-400',
    danger:
      'bg-[#9a3f38] text-white shadow-sm hover:bg-[#86362f] active:translate-y-px disabled:bg-neutral-200 disabled:text-neutral-500 disabled:shadow-none',
    ghost:
      'text-neutral-600 hover:bg-neutral-900/[0.05] hover:text-neutral-900 disabled:text-neutral-400',
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-9 px-4 text-sm',
    lg: 'h-11 px-5 text-sm',
  };

  const classes = cx(base, variants[variant], sizes[size], className);

  return (
    <button
      type={type}
      className={classes}
      onClick={onClick}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? (
        <>
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          {children}
        </>
      ) : (
        <>
          {Icon && (
            <Icon
              className={cx(
                'h-4 w-4 shrink-0 transition-transform duration-300',
                !iconOnly && 'group-hover:-translate-y-px',
              )}
            />
          )}
          {children}
        </>
      )}
    </button>
  );
}
