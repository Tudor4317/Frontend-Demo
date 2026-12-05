import { useEffect, useState } from 'react';
import { ToastContainer, toastState } from './Toast.jsx';

/**
 * A tiny React provider that listens to the global toast state
 * (managed via showToast()) and renders a <ToastContainer />
 * at the root of the app so toasts appear on top of everything.
 *
 * The toast state itself lives outside of React (in Toast.jsx)
 * so that non-component code (API hooks, interceptors) can fire
 * toasts without needing a context ref.
 */

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    // Sync initial state
    setToasts([...toastState.toasts]);

    // Subscribe to future changes
    const listener = (next) => setToasts(next);
    toastState.listeners.add(listener);

    return () => {
      toastState.listeners.delete(listener);
    };
  }, []);

  const dismiss = (id) => toastState.dismiss(id);

  return (
    <>
      {children}
      <ToastContainer toasts={toasts} dismiss={dismiss} />
    </>
  );
}
