import { Link } from 'react-router-dom';
import Card, { CardContent } from './Card.jsx';
import Badge from './Badge.jsx';
import { ImageIcon, CalendarIcon, ExternalLinkIcon } from './icons.jsx';
import { showToast } from './Toast.jsx';

/**
 * Renders the list of past upload sessions with thumbnails.
 *
 * Each session object is expected to have:
 *  { id, originalName, thumbnailUrl, processedImageUrl, metadata, createdAt, status }
 */
export default function SessionList({
  sessions,
  loading,
  error,
  hasMore,
  onLoadMore,
  onSessionClick,
}) {
  if (loading && sessions.length === 0) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="flex items-center gap-4 p-4">
              <div className="h-16 w-16 flex-shrink-0 rounded bg-neutral-200" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 rounded bg-neutral-200" />
                <div className="h-3 w-1/2 rounded bg-neutral-200" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-8 text-center text-neutral-500">
        <p>Error loading sessions: {error}</p>
      </div>
    );
  }

  if (!sessions.length) {
    return (
      <div className="py-12 text-center">
        <ImageIcon className="mx-auto mb-4 h-12 w-12 text-neutral-300" />
        <p className="text-neutral-600">No sessions yet. Upload a photo to get started.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sessions.map((session) => (
        <SessionItem
          key={session.id}
          session={session}
          onClick={() => onSessionClick?.(session)}
        />
      ))}

      {hasMore && (
        <div className="pt-4 text-center">
          <button
            type="button"
            onClick={() => {
              if (onLoadMore) onLoadMore();
              else showToast({ title: 'End of list', type: 'warning' });
            }}
            className="text-sm font-medium text-primary-600 hover:text-primary-700"
          >
            Load more
          </button>
        </div>
      )}
    </div>
  );
}

function SessionItem({ session, onClick }) {
  const { id, originalName, thumbnailUrl, metadata, createdAt, status } = session;
  const date = createdAt ? new Date(createdAt).toLocaleString() : '—';
  const treeCount = metadata?.treeCount ?? metadata?.treesDetected;

  const content = (
    <Card
      className="group flex items-center gap-4 p-4 transition-all hover:shadow-cardHover"
      onClick={onClick}
    >
      <div className="relative flex-shrink-0">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={originalName}
            className="h-16 w-16 rounded border border-neutral-200 object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded border border-neutral-200 bg-neutral-100">
            <ImageIcon className="h-6 w-6 text-neutral-400" />
          </div>
        )}
        {status && (
          <Badge
            variant={status === 'success' ? 'success' : status === 'failed' ? 'error' : 'warning'}
            className="absolute -bottom-1 -right-1"
          >
            {status}
          </Badge>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-medium text-neutral-800 group-hover:text-primary-700 truncate">
          {originalName || `session-${id?.slice(0, 8)}`}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
          {createdAt && (
            <>
              <span className="inline-flex items-center gap-1">
                <CalendarIcon className="h-3 w-3" />
                {date}
              </span>
            </>
          )}
          {treeCount !== undefined && (
            <span className="inline-flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-500" />
              {treeCount} trees
            </span>
          )}
        </div>
      </div>

      <ExternalLinkIcon className="h-5 w-5 flex-shrink-0 text-neutral-400 group-hover:text-neutral-600" />
    </Card>
  );

  // If a click handler was provided, wrap with a div; otherwise wrap in a Link.
  if (onClick) {
    return (
      <div
        onClick={onClick}
        className="block cursor-pointer"
      >
        {content}
      </div>
    );
  }

  return <Link to={`/sessions/${id}`} className="block">{content}</Link>;
}
