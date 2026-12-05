import { useEffect } from 'react';
import { CheckIcon, WarningIcon, AlertCircleIcon, XIcon } from './icons';
import cx from './cx';

/**
 * A dismissible toast notification shown at the bottom-right of the screen.
 *
 * Usage:
 *   import { showToast } from '../components/Toast';
 *   showToast({ title: 'Upload complete', message: '…', type: 'success' });
 */
// The module-level toast state. Exported so <ToastProvider> can subscribe.
export const toastState = {
  toasts: [],
  listeners: new Set(),
  show(toast) {
    const id = Math.random().toString(36).slice(2, 11);
    const t = { id, ...toast };
    this.toasts.push(t);
    this.listeners.forEach((l) => l([...this.toasts]));
    return id;
  },
  dismiss(id) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.listeners.forEach((l) => l([...this.toasts]));
  },
};

export const showToast = (toast) => toastState.show(toast);

// Internal: the actual component rendered by the provider.
export function ToastContainer({ toasts, dismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss }) {
  const { title, message, type = 'default', duration = 5000 } = toast;

  useEffect(() => {
    if (duration) {
      const timer = setTimeout(() => onDismiss(toast.id), duration);
      return () => clearTimeout(timer);
    }
  }, [toast.id, duration, onDismiss]);

  const icons = {
    success: <CheckIcon className="h-5 w-5 text-primary-500" />,
    warning: <WarningIcon className="h-5 w-5 text-amber-500" />,
    error: <AlertCircleIcon className="h-5 w-5 text-red-500" />,
    default: <CheckIcon className="h-5 w-5 text-neutral-500" />,
  };

  const variantClasses = {
    success: 'border-l-4 border-primary-500',
    error: 'border-l-4 border-red-500',
    warning: 'border-l-4 border-amber-500',
    default: 'border-l-4 border-neutral-300',
  };

  return (
    <div
      className={cx(
        'flex w-80 max-w-sm items-start gap-3 rounded-md bg-white p-4 shadow-lg',
        variantClasses[type],
        'animate-fade-in',
      )}
    >
      <div className="shrink-0 pt-0.5">{icons[type] || icons.default}</div>
      <div className="flex-1">
        {title && <p className="text-sm font-semibold text-neutral-800">{title}</p>}
        {message && <p className="text-sm text-neutral-600">{message}</p>}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600"
      >
        <XIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

// A thin React hook consumers can import where needed. Most of the app uses
// showToast() directly, but this is handy inside components that need to react
// to dismiss events.
export const useToast = () => {
  const show = (toast) => toastState.show(toast);
  const dismiss = (id) => toastState.dismiss(id);
  return { show, dismiss, showToast };
};
