import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchUploadProgress, uploadPhoto, uploadFolder } from '../api/apiClient';
import { showToast } from '../components/Toast';

// The transfer is quick compared with detection, so it takes the first slice of
// the overall bar and the server-reported analysis fills the rest.
const UPLOAD_SHARE = 10;

const makeJobId = () => {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `job-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

/**
 * useUpload
 *
 * Encapsulates the photo/folder upload flow. Detection is slow enough that the
 * UI has to tell the user what is happening, so besides the result this hook
 * reports a real, monotonic percentage and the phase the backend is in:
 *
 *  - uploadPhoto(file)  => Promise<processedResult>
 *  - uploadFolder(files) => Promise<processedResult>
 *  - result / error / loading
 *  - stage:     'uploading' | 'processing' | null
 *  - progress:  0-100 for the whole job (transfer + analysis)
 *  - detail:    what the backend is doing, e.g. "window 63/140"
 *  - elapsed:   seconds spent on the current upload
 *  - durationSeconds: seconds the last successful upload took
 *  - reset()
 *
 * The POST only returns once the analysis is finished, so while it is in flight
 * the hook polls GET /api/progress/{jobId}; the id travels with the multipart
 * body and points at an in-process registry on the server.
 */
export function useUpload() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(null);
  const [stage, setStage] = useState(null);
  const [detail, setDetail] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(null);
  const [error, setError] = useState(null);
  const timerRef = useRef(null);
  const pollRef = useRef(null);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => {
    stopTimer();
    stopPolling();
  }, [stopTimer, stopPolling]);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
    setProgress(null);
    setStage(null);
    setDetail('');
    setElapsed(0);
  }, []);

  const doUpload = useCallback(
    async (apiFn, label) => {
      setLoading(true);
      setError(null);
      setProgress(0);
      setStage('uploading');
      setDetail('');
      setElapsed(0);
      setDurationSeconds(null);

      const jobId = makeJobId();
      const startedAt = Date.now();

      // Never let a late report move the bar backwards.
      const applyProgress = (value) => {
        if (!Number.isFinite(value)) return;
        setProgress((previous) =>
          Math.max(previous ?? 0, Math.min(99, Math.round(value))),
        );
      };

      stopTimer();
      timerRef.current = setInterval(() => {
        setElapsed((Date.now() - startedAt) / 1000);
      }, 250);

      stopPolling();
      pollRef.current = setInterval(async () => {
        try {
          const state = await fetchUploadProgress(jobId);
          if (!state) return;
          setStage('processing');
          applyProgress(UPLOAD_SHARE + (Number(state.percent) || 0) * 0.9);
          setDetail(state.detail || '');
        } catch {
          // The server has not registered the job yet: the body is still
          // uploading, and onUploadProgress already covers that phase.
        }
      }, 500);

      const onUploadProgress = (event) => {
        if (!event?.total) return;
        const percent = (event.loaded / event.total) * 100;
        applyProgress((percent * UPLOAD_SHARE) / 100);
        if (percent >= 100) setStage('processing');
      };

      try {
        const data = await apiFn(onUploadProgress, jobId);
        const seconds = (Date.now() - startedAt) / 1000;
        setResult(data);
        setProgress(100);
        setDetail('');
        setDurationSeconds(seconds);
        showToast({
          title: `${label} complete`,
          message: data?.originalName
            ? `${data.originalName} — ${seconds.toFixed(1)}s`
            : `Finished in ${seconds.toFixed(1)}s`,
          type: 'success',
        });
        return data;
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.response?.data?.detail ||
          err.message ||
          'Something went wrong. Please try again.';
        setError(msg);
        showToast({
          title: `${label} failed`,
          message: msg,
          type: 'error',
        });
        throw err;
      } finally {
        stopPolling();
        stopTimer();
        setLoading(false);
        setStage(null);
        setDetail('');
      }
    },
    [stopPolling, stopTimer],
  );

  const uploadSingle = useCallback(
    (file) =>
      doUpload(
        (onUploadProgress, jobId) =>
          uploadPhoto(file, { onUploadProgress, jobId }),
        'Photo upload',
      ),
    [doUpload],
  );

  const uploadMany = useCallback(
    (files) =>
      doUpload(
        (onUploadProgress, jobId) =>
          uploadFolder(files, { onUploadProgress, jobId }),
        'Folder upload',
      ),
    [doUpload],
  );

  return {
    result,
    loading,
    progress,
    stage,
    detail,
    elapsed,
    durationSeconds,
    error,
    reset,
    uploadPhoto: uploadSingle,
    uploadFolder: uploadMany,
  };
}

export default useUpload;
