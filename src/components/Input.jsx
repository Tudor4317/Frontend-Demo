import cx from './cx';

/**
 * Label + input pair with validation state and optional helper text.
 *
 * The control itself is styled in `styles/globals.css` so inline inputs and
 * textareas across the app stay consistent. Here we only own the label,
 * spacing and validation colour.
 */
export default function Input({
  label,
  name,
  type = 'text',
  placeholder,
  error,
  helperText,
  disabled,
  className,
  ...rest
}) {
  return (
    <div className="mb-4">
      {label && (
        <label
          htmlFor={name}
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.09em] text-neutral-500"
        >
          {label}
        </label>
      )}
      <input
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        className={cx(
          'block w-full rounded-xl border-neutral-300/80 bg-white/90 px-3.5 py-2.5 text-sm text-neutral-800 shadow-sm transition duration-200 placeholder:text-neutral-400',
          'focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20',
          'disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500',
          error && 'border-red-400 focus:border-red-500 focus:ring-red-500/20',
          className,
        )}
        {...rest}
      />
      {(error || helperText) && (
        <p className={cx('mt-1.5 text-xs', error ? 'text-red-600' : 'text-neutral-500')}>
          {error || helperText}
        </p>
      )}
    </div>
  );
}
