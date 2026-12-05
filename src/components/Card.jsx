import cx from './cx';

/**
 * A flexible card container: a sheet of paper with a hairline border and a
 * soft, grounded shadow. Rounded corners stay restrained so the app reads
 * more like a grown-up tool than a template.
 */
export default function Card({ children, className, onClick, ...rest }) {
  return (
    <div
      className={cx(
        'rounded-2xl border border-neutral-200/70 bg-white/85 shadow-card backdrop-blur-sm transition-all duration-300',
        onClick && 'cursor-pointer hover:-translate-y-0.5 hover:shadow-cardHover',
        className,
      )}
      onClick={onClick}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className }) {
  return (
    <div className={cx('border-b border-neutral-200/60 px-6 py-4', className)}>
      {children}
    </div>
  );
}

export function CardContent({ children, className }) {
  return <div className={cx('px-6 py-5', className)}>{children}</div>;
}

export function CardFooter({ children, className }) {
  return (
    <div
      className={cx(
        'rounded-b-2xl border-t border-neutral-200/60 bg-neutral-50/60 px-6 py-3',
        className,
      )}
    >
      {children}
    </div>
  );
}
