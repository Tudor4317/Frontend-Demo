import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchSessions, fetchSession } from '../api/apiClient';
import { showToast } from '../components/Toast';

/**
 * useSessions
 *
 * Fetches the paginated list of past upload sessions.
 *  - sessions:  array of session summaries
 *  - loading:   initial fetch in progress
 *  - error:     latest error
 *  - page:      current page number (1-based)
 *  - hasMore:   whether more pages exist (set by the backend's pagination)
 *  - refetch:   re-fetches the current page
 *  - loadPage:  fetch a specific page
 */
export function useSessions(initialPage = 1) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(initialPage);
  const [hasMore, setHasMore] = useState(false);

  // Keep a ref to the latest page so loadPage can stay stable (no stale closure).
  const pageRef = useRef(page);
  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  const loadPage = useCallback(async (targetPage = pageRef.current) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSessions({ page: targetPage, limit: 12 });
      const list = data.sessions || data.results || [];
      setSessions(list);
      const total = data.pagination?.total || data.total || list.length;
      const perPage = data.pagination?.perPage || 12;
      setHasMore(targetPage * perPage < total);
      setPage(targetPage);
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Failed to load sessions.';
      setError(msg);
      showToast({ title: 'Error', message: msg, type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  const refetch = useCallback(() => loadPage(pageRef.current), [loadPage]);

  // Auto-fetch on mount
  useEffect(() => {
    loadPage(initialPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once on mount

  return { sessions, loading, error, page, hasMore, loadPage, refetch, setPage };
}

/**
 * useSession
 *
 * Fetches a single session by id.
 */
export function useSession(id) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchSession(id);
        if (!cancelled) setSession(data);
      } catch (err) {
        if (!cancelled) {
          const msg = err?.response?.data?.message || err.message || 'Failed to load session.';
          setError(msg);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  return { session, loading, error };
}
