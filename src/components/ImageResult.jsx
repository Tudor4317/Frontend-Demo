import { useState } from 'react';
import Card, { CardContent, CardHeader, CardFooter } from './Card.jsx';
import Badge from './Badge.jsx';
import TreeEditor from './TreeEditor.jsx';
import MetadataTable from './MetadataTable.jsx';
import { detectionMetadata } from './metadata.js';
import { DownloadIcon } from './icons.jsx';
import { showToast } from './Toast.jsx';
import { exportTreesBlob } from '../api';

/**
 * Displays the processed image returned by the backend together with the
 * detection summary.
 *
 * `result` shape (from POST /api/upload):
 *  { id, originalName, processedImageUrl, metadata: {...}, treeCount, createdAt }
 */
export default function ImageResult({ result, blobUrl, durationSeconds, bare = false }) {
  // Live count from the tree review overlay, so the summary reflects a saved
  // edit without refetching the session.
  const [liveCount, setLiveCount] = useState(null);
  if (!result) return null;

  const imageUrl = blobUrl || result.processedImageUrl;
  const metadata = result.metadata || {};
  const displayMetadata = detectionMetadata(
    liveCount != null ? { ...metadata, treeCount: liveCount } : metadata,
  );
  const originalName = result.originalName || 'processed';
  const treeCount = liveCount ?? metadata.treeCount ?? result.treeCount;

  if (bare) {
    return (
      <div className="w-full animate-slide-up overflow-hidden rounded-2xl border border-neutral-200/70 bg-white">
        <div className="border-b border-neutral-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-lg font-semibold text-neutral-900">Detection result</h3>
              <p className="truncate text-xs text-neutral-500" title={originalName}>
                {originalName}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              {durationSeconds != null && (
                <span className="hidden text-xs tabular-nums text-neutral-400 sm:inline">
                  {durationSeconds.toFixed(1)}s
                </span>
              )}
              <Badge variant="success">Processed</Badge>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-center gap-4 px-6 py-5">
          <TreeEditor
            target={{ kind: 'session', id: result.id }}
            fallbackImageUrl={imageUrl}
            alt={originalName}
            readOnly
            onCountChange={setLiveCount}
          />

          {result.id && treeCount > 0 && <TreeExportButtons sessionId={result.id} />}
        </div>
        <div className="border-t border-neutral-100 bg-neutral-50/60 px-6 py-5">
          <MetadataTable metadata={displayMetadata} />
        </div>
      </div>
    );
  }

  return (
    <Card className="w-full animate-slide-up overflow-hidden">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold text-neutral-900">Detection result</h3>
            <p className="truncate text-xs text-neutral-500" title={originalName}>
              {originalName}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {durationSeconds != null && (
              <span className="hidden text-xs tabular-nums text-neutral-400 sm:inline">
                {durationSeconds.toFixed(1)}s
              </span>
            )}
            <Badge variant="success">Processed</Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col items-center gap-4">
        <TreeEditor
          target={{ kind: 'session', id: result.id }}
          fallbackImageUrl={imageUrl}
          alt={originalName}
          readOnly
          onCountChange={setLiveCount}
        />

        {result.id && treeCount > 0 && <TreeExportButtons sessionId={result.id} />}
      </CardContent>

      <CardFooter className="py-5">
        <MetadataTable metadata={displayMetadata} />
      </CardFooter>
    </Card>
  );
}

/**
 * Coordinate export: the same trees shown in the preview, as a CSV table or a
 * GeoJSON point layer for QGIS/ArcGIS.
 */
function TreeExportButtons({ sessionId }) {
  const [busy, setBusy] = useState(null);

  const download = async (format) => {
    setBusy(format);
    try {
      const blob = await exportTreesBlob({ sessionId }, format);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `trees.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast({
        title: 'Export failed',
        message: 'Could not build the tree coordinate file.',
        type: 'error',
      });
    } finally {
      setBusy(null);
    }
  };

  const button =
    'inline-flex items-center gap-1.5 rounded-lg border border-neutral-300/80 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:border-primary-400 hover:text-primary-800 disabled:opacity-60';

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <span className="text-xs text-neutral-400">Tree coordinates</span>
      <button
        type="button"
        className={button}
        onClick={() => download('csv')}
        disabled={busy != null}
      >
        <DownloadIcon className="h-3.5 w-3.5" />
        {busy === 'csv' ? 'Preparing…' : 'CSV'}
      </button>
      <button
        type="button"
        className={button}
        onClick={() => download('geojson')}
        disabled={busy != null}
      >
        <DownloadIcon className="h-3.5 w-3.5" />
        {busy === 'geojson' ? 'Preparing…' : 'GeoJSON'}
      </button>
    </div>
  );
}
