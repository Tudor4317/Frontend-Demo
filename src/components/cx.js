/**
 * cx(...args) — a tiny, zero-dependency class-name utility.
 *
 * Accepts strings, numbers, booleans, null/undefined, and objects.
 * Falsy values are dropped; truthy object keys are included.
 *
 *   cx('px-4', isActive && 'bg-blue-500', { 'text-sm': true, 'font-bold': false })
 *   // => "px-4 bg-blue-500 text-sm"
 *
 * (Replaces the `classnames` package to keep dependencies minimal.)
 */
export default function cx(...args) {
  const classes = [];

  for (const arg of args) {
    if (!arg) continue;

    if (typeof arg === 'string' || typeof arg === 'number') {
      classes.push(arg);
    } else if (Array.isArray(arg)) {
      // Recurse into arrays
      const nested = cx(...arg);
      if (nested) classes.push(nested);
    } else if (typeof arg === 'object') {
      // Object form: { 'class-name': boolean }
      for (const [key, value] of Object.entries(arg)) {
        if (value) classes.push(key);
      }
    }
  }

  return classes.join(' ');
}
