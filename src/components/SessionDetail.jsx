import { Link } from 'react-router-dom';
import Card, { CardContent, CardHeader, CardFooter } from './Card.jsx';
import Badge from './Badge.jsx';
import TreeEditor from './TreeEditor.jsx';
import MetadataTable from './MetadataTable.jsx';
import { detectionMetadata } from './metadata.js';
import { ArrowLeftIcon, ImageIcon } from './icons.jsx';
import { showToast } from './Toast.jsx';

/**
 * Full-detail view of a single processed session.
 * Used on the /sessions/:id route.
 *
 * `session` shape:
 *  { id, originalName, processedImageUrl, metadata: {...}, createdAt, status }
 */
export default function SessionDetail({ session }) {
  if (!session) return null;

  const { id, originalName, processedImageUrl, metadata = {}, createdAt, status } = session;
  const date = createdAt ? new Date(createdAt).toLocaleString() : '—';

  return (
    <div className="max-w-4xl space-y-6">
      {/* Back link */}
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Back to workspace
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <ImageIcon className="h-6 w-6 text-accent-600" />
            <div>
              <h2 className="text-xl font-semibold text-neutral-800">
                {originalName || `Session ${id?.slice(0, 8)}`}
              </h2>
              <p className="text-sm text-neutral-500">
                {date} • {status || 'processed'}
              </p>
            </div>
            {status && (
              <Badge
                variant={status === 'success' ? 'success' : status === 'failed' ? 'error' : 'warning'}
                className="ml-auto"
              >
                {status}
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <TreeEditor
            target={{ kind: 'session', id }}
            fallbackImageUrl={processedImageUrl}
            alt={originalName}
          />

          {/* Metadata section */}
          <div className="min-w-0">
            <h3 className="mb-3 text-sm font-semibold text-neutral-700">
              Metadata
            </h3>
            <MetadataTable metadata={detectionMetadata(metadata)} />
          </div>
        </CardContent>

        <CardFooter>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(id || '');
              showToast({ title: 'Copied', message: 'Session ID copied to clipboard.', type: 'success' });
            }}
            className="text-xs text-neutral-500 hover:text-neutral-800"
          >
            Session ID: {id}
          </button>
        </CardFooter>
      </Card>
    </div>
  );
}
