import { useState } from 'react';
import SessionList from '../components/SessionList.jsx';
import SessionDetail from '../components/SessionDetail.jsx';
import { useSessions } from '../hooks/useSessions.js';

/**
 * Top-level Sessions page.
 *
 *  - Lists the user's past sessions.
 *  - Selecting a session shows its full detail (image + metadata) inline.
 *  - A "Back to list" button returns to the list view.
 */
export default function SessionsPage() {
  const [selected, setSelected] = useState(null);
  const { sessions, loading, error, hasMore, loadPage, page } = useSessions();

  if (selected) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelected(null)}
          className="text-sm text-neutral-600 hover:text-neutral-900"
        >
          ← Back to all sessions
        </button>
        <SessionDetail session={selected} />
      </div>
    );
  }

  return (
    <SessionList
      sessions={sessions}
      loading={loading}
      error={error}
      hasMore={hasMore}
      onLoadMore={() => loadPage(page + 1)}
      onSessionClick={setSelected}
    />
  );
}
