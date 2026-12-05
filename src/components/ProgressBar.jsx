import cx from './cx';

/**
 * A thin progress bar with an animated fill.
 * Shows determinate progress when `value` is a number 0–100.
 */
export default function ProgressBar({
  value,
  max = 100,
  className,
  label,
  showPercent = true,
  indeterminate = false,
}) {
  const pct = Math.max(0, Math.min(max, value || 0));
  const percent = (pct / max) * 100;

  return (
    <div className={cx('w-full', className)}>
      {label && (
        <div className="mb-1 flex justify-between text-xs text-neutral-600">
          <span>{label}</span>
          {showPercent && !indeterminate && <span>{Math.round(percent)}%</span>}
        </div>
      )}
      <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-200">
        <div
          className={cx(
            'h-full rounded-full bg-primary-600 transition-all duration-300 ease-out',
            indeterminate && 'animate-pulse bg-primary-400',
          )}
          style={{ width: indeterminate ? '100%' : `${percent}%` }}
        />
      </div>
    </div>
  );
}
