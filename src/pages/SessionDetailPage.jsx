import { useParams } from 'react-router-dom';
import { useSession } from '../hooks/useSessions.js';
import SessionDetail from '../components/SessionDetail.jsx';
import { RefreshCwIcon } from '../components/icons.jsx';

/**
 * /sessions/:id — shows the full detail of a single processed session,
 * fetched directly from the backend.
 */
export default function SessionDetailPage() {
  const { id } = useParams();
  const { session, loading, error } = useSession(id);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-neutral-600">
        <RefreshCwIcon className="h-4 w-4 animate-spin" />
        Loading session…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (!session) {
    return (
      <div className="text-center py-8 text-neutral-500">
        Session not found.
      </div>
    );
  }

  return <SessionDetail session={session} />;
}
