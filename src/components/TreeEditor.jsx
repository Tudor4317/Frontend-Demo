import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import ImageViewer, { ViewerScaleContext } from './ImageViewer.jsx';
import {
  fetchSessionTrees,
  saveSessionTrees,
  fetchLibraryTrees,
  saveLibraryTrees,
} from '../api/apiClient';
import { showToast } from './Toast.jsx';
import { PencilIcon, RedoIcon, UndoIcon } from './icons.jsx';
import cx from './cx.js';

/**
 * Interactive tree editor for one processed image.
 *
 * Works for both upload sessions and saved library images — the only
 * difference is which endpoint the review state is fetched from / saved to.
 *
 * The backend serves an unannotated preview plus every detection box, split
 * into confident trees (cyan) and low-confidence proposals (amber). In edit
 * mode a ring can be clicked to stop counting that tree (click again to
 * restore it), and dragging on the image draws a crown the model missed.
 *
 * Improvements over the old inline review:
 *  - undo / redo history (Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z, Ctrl/Cmd+Y)
 *  - drag-to-size additions instead of a fixed-size click
 *  - a proper toolbar with modes, a signed-off count and dirty-state save
 *  - keyboard cancel (Esc) and a compact legend that survives at fit zoom
 *  - one component used by the library modal and the session detail view
 *
 * `readOnly` renders the same overlay without any editing affordances (used
 * by the upload result, where review now lives in the library).
 */
const ENDPOINTS = {
  session: { fetch: fetchSessionTrees, save: saveSessionTrees },
  image: { fetch: fetchLibraryTrees, save: saveLibraryTrees },
};

const MAX_HISTORY = 50;

const sortIds = (list) => [...list].sort((a, b) => a - b);
const signatureOf = (removedList, addedList) =>
  JSON.stringify({
    removed: sortIds(removedList),
    added: addedList.map((box) => box.map((value) => Math.round(value * 10) / 10)),
  });

export default function TreeEditor({
  target,
  fallbackImageUrl,
  alt = 'processed',
  readOnly = false,
  initialEditing = false,
  onSaved,
  onCountChange,
  onDirtyChange,
  className,
}) {
  const endpoints = ENDPOINTS[target?.kind] || ENDPOINTS.session;
  const reviewId = target?.id;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [addMode, setAddMode] = useState(false);
  const [removed, setRemoved] = useState([]);
  const [added, setAdded] = useState([]);
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [drag, setDrag] = useState(null);
  const [saving, setSaving] = useState(false);

  /* ------------------------------ load ------------------------------ */
  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError(null);
    setEditing(false);
    setAddMode(false);
    setRemoved([]);
    setAdded([]);
    setPast([]);
    setFuture([]);
    if (!reviewId) return undefined;

    setLoading(true);
    endpoints
      .fetch(reviewId)
      .then((payload) => {
        if (cancelled) return;
        setData(payload);
        setRemoved(payload.removed || []);
        setAdded(payload.added || []);
        setEditing(!readOnly && initialEditing && Boolean(payload.editable));
      })
      .catch(() => {
        if (!cancelled) {
          setData(null);
          setError('Could not load the tree review for this image.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // `endpoints` is derived from target.kind; reviewId covers the identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewId, target?.kind, readOnly, initialEditing]);

  const detections = useMemo(() => data?.detections || [], [data]);
  const width = data?.width || 0;
  const height = data?.height || 0;
  const editable = Boolean(data?.editable) && detections.length > 0;
  const removedSet = useMemo(() => new Set(removed), [removed]);

  const medianBox = useMemo(() => {
    if (!detections.length) return { w: 24, h: 24 };
    const widths = detections.map((d) => d.xmax - d.xmin).sort((a, b) => a - b);
    const heights = detections.map((d) => d.ymax - d.ymin).sort((a, b) => a - b);
    const mid = Math.floor(detections.length / 2);
    return { w: Math.max(12, widths[mid]), h: Math.max(12, heights[mid]) };
  }, [detections]);

  const live = useMemo(() => {
    let confirmed = 0;
    let review = 0;
    for (const det of detections) {
      if (removedSet.has(det.id)) continue;
      if (det.confidence === 'review') review += 1;
      else confirmed += 1;
    }
    return { confirmed, review, counted: confirmed + review + added.length };
  }, [detections, removedSet, added.length]);

  useEffect(() => {
    onCountChange?.(editable ? live.counted : null);
  }, [editable, live.counted, onCountChange]);

  const savedSignature = useMemo(
    () => signatureOf(data?.removed || [], data?.added || []),
    [data],
  );
  const dirty = signatureOf(removed, added) !== savedSignature;

  useEffect(() => {
    onDirtyChange?.(editing && dirty);
  }, [editing, dirty, onDirtyChange]);

  /* ---------------------------- mutations ---------------------------- */
  const commit = useCallback(
    (nextRemoved, nextAdded) => {
      setPast((stack) => [...stack, { removed, added }].slice(-MAX_HISTORY));
      setFuture([]);
      setRemoved(nextRemoved);
      setAdded(nextAdded);
    },
    [removed, added],
  );

  const toggle = (id) => {
    if (!editing || addMode) return;
    commit(
      removed.includes(id) ? removed.filter((value) => value !== id) : [...removed, id],
      added,
    );
  };

  const removeAdded = (index) => {
    if (!editing || addMode) return;
    commit(removed, added.filter((_, i) => i !== index));
  };

  const undo = useCallback(() => {
    if (!past.length) return;
    const previous = past[past.length - 1];
    setFuture((stack) => [{ removed, added }, ...stack]);
    setRemoved(previous.removed);
    setAdded(previous.added);
    setPast((stack) => stack.slice(0, -1));
  }, [past, removed, added]);

  const redo = useCallback(() => {
    if (!future.length) return;
    const next = future[0];
    setPast((stack) => [...stack, { removed, added }].slice(-MAX_HISTORY));
    setRemoved(next.removed);
    setAdded(next.added);
    setFuture((stack) => stack.slice(1));
  }, [future, removed, added]);

  const reset = () => {
    if (!editing) return;
    if (!removed.length && !added.length) return;
    commit([], []);
  };

  const cancel = useCallback(() => {
    setEditing(false);
    setAddMode(false);
    setDrag(null);
    setPast([]);
    setFuture([]);
    setRemoved(data?.removed || []);
    setAdded(data?.added || []);
  }, [data]);

  const save = useCallback(async () => {
    if (!dirty || saving) return;
    setSaving(true);
    try {
      const payload = await endpoints.save(reviewId, { removed, added });
      setData(payload);
      setRemoved(payload.removed || []);
      setAdded(payload.added || []);
      setPast([]);
      setFuture([]);
      setEditing(false);
      setAddMode(false);
      setDrag(null);
      showToast({
        title: 'Trees saved',
        message: `${payload.treeCount} trees counted on this image.`,
        type: 'success',
      });
      onSaved?.(payload);
    } catch (err) {
      showToast({
        title: 'Save failed',
        message: err?.response?.data?.detail || 'Could not save the tree review.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  }, [dirty, saving, endpoints, reviewId, removed, added, onSaved]);

  /* --------------------------- shortcuts ---------------------------- */
  useEffect(() => {
    if (!editing) return undefined;
    const onKey = (event) => {
      const mod = event.ctrlKey || event.metaKey;
      if (event.key === 'Escape') {
        event.preventDefault();
        cancel();
      } else if (mod && !event.shiftKey && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        undo();
      } else if (
        (mod && event.shiftKey && event.key.toLowerCase() === 'z') ||
        (mod && event.key.toLowerCase() === 'y')
      ) {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing, cancel, undo, redo]);

  /* -------------------------- drag to add --------------------------- */
  const pointerToImage = (event, rect) => {
    const x = ((event.clientX - rect.left) / rect.width) * width;
    const y = ((event.clientY - rect.top) / rect.height) * height;
    return {
      x: Math.min(width, Math.max(0, x)),
      y: Math.min(height, Math.max(0, y)),
    };
  };

  const onAddPointerDown = (event) => {
    if (!editing || !addMode) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture is an enhancement: the editor still works without it.
    }
    const point = pointerToImage(event, rect);
    setDrag({ x0: point.x, y0: point.y, x1: point.x, y1: point.y });
  };

  const onAddPointerMove = (event) => {
    if (!drag) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const point = pointerToImage(event, rect);
    setDrag({ ...drag, x1: point.x, y1: point.y });
  };

  const finishAdd = () => {
    if (!drag) return;
    const x0 = Math.min(drag.x0, drag.x1);
    const y0 = Math.min(drag.y0, drag.y1);
    const dragged = Math.abs(drag.x1 - drag.x0) >= 4 && Math.abs(drag.y1 - drag.y0) >= 4;
    let box;
    if (dragged) {
      box = [x0, y0, Math.max(drag.x0, drag.x1), Math.max(drag.y0, drag.y1)];
    } else {
      // A plain click drops a crown of the median detected size.
      box = [
        Math.max(0, Math.min(width - medianBox.w, drag.x0 - medianBox.w / 2)),
        Math.max(0, Math.min(height - medianBox.h, drag.y0 - medianBox.h / 2)),
        Math.max(0, Math.min(width - medianBox.w, drag.x0 - medianBox.w / 2)) +
          medianBox.w,
        Math.max(0, Math.min(height - medianBox.h, drag.y0 - medianBox.h / 2)) +
          medianBox.h,
      ];
    }
    setDrag(null);
    commit(
      removed,
      [...added, box.map((value) => Math.round(value * 10) / 10)],
    );
  };

  /* ----------------------------- render ----------------------------- */
  if (loading) {
    return (
      <div className={cx('w-full space-y-3', className)}>
        <div className="h-[52vh] w-full animate-pulse rounded-xl border border-neutral-200 bg-neutral-100" />
        <p className="text-center text-xs text-neutral-500">Loading tree review…</p>
      </div>
    );
  }

  if (!data || !editable) {
    return (
      <div className={cx('w-full space-y-2', className)}>
        {error ? (
          <div className="flex h-60 w-full items-center justify-center rounded-xl border border-red-200 bg-red-50">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        ) : fallbackImageUrl ? (
          <ImageViewer src={fallbackImageUrl} alt={alt} />
        ) : (
          <div className="flex h-60 w-full items-center justify-center rounded-xl border border-neutral-200 bg-neutral-100">
            <p className="text-neutral-500">No preview image available.</p>
          </div>
        )}
        {!loading && data && (
          <p className="text-center text-xs text-neutral-500">
            Per-tree editing is not available for this image.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={cx('w-full space-y-3', className)}>
      <StatusBar
        editing={editing}
        readOnly={readOnly}
        live={live}
        removedCount={removed.length}
        addedCount={added.length}
        edited={Boolean(data.edited)}
        dirty={dirty}
        saving={saving}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        addMode={addMode}
        onStart={() => setEditing(true)}
        onToggleMode={() => setAddMode((value) => !value)}
        onUndo={undo}
        onRedo={redo}
        onReset={reset}
        onCancel={cancel}
        onSave={save}
      />

      <ImageViewer
        src={data.imageUrl || fallbackImageUrl}
        alt={alt}
        imageWidth={width}
        imageHeight={height}
      >
        {editing && addMode && (
          <div
            className="pointer-events-auto absolute inset-0 cursor-crosshair touch-none"
            onPointerDown={onAddPointerDown}
            onPointerMove={onAddPointerMove}
            onPointerUp={finishAdd}
            onPointerCancel={() => setDrag(null)}
          />
        )}

        <TreeMarks
          width={width}
          height={height}
          detections={detections}
          removedSet={removedSet}
          editing={editing}
          addMode={addMode}
          added={added}
          drag={drag}
          toggle={toggle}
          removeAdded={removeAdded}
        />
      </ImageViewer>

      {editing && (
        <p className="rounded-lg bg-neutral-50 px-3 py-2 text-[11px] leading-relaxed text-neutral-600">
          <span className="font-semibold text-neutral-700">Exclude:</span> click a
          ring to stop counting it, click it again to restore. Use{' '}
          <span className="font-semibold text-neutral-700">Add tree</span> and then
          click (median crown size) or drag (custom size) on the image.{' '}
          <span className="font-semibold text-neutral-700">Shortcuts:</span> Esc
          cancels, Ctrl/⌘+Z undoes, Shift+Ctrl/⌘+Z redoes.
        </p>
      )}
      {!editing && data.edited && (
        <p className="text-[11px] text-neutral-500">
          Review saved · CSV, GeoJSON and the tree count all use the edited list.
        </p>
      )}
    </div>
  );
}

/* ------------------------------ status bar ------------------------------ */
function StatusBar({
  editing,
  readOnly,
  live,
  removedCount,
  addedCount,
  edited,
  dirty,
  saving,
  canUndo,
  canRedo,
  addMode,
  onStart,
  onToggleMode,
  onUndo,
  onRedo,
  onReset,
  onCancel,
  onSave,
}) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 shadow-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
        <span className="text-sm font-semibold text-neutral-900">
          {live.counted} trees counted
        </span>
        <Chip color="cyan" label={`${live.confirmed} confirmed`} />
        <Chip color="amber" label={`${live.review} need a look`} />
        {removedCount > 0 && <Chip color="neutral" label={`${removedCount} excluded`} />}
        {addedCount > 0 && <Chip color="emerald" label={`${addedCount} added`} />}
        {edited && !dirty && <Chip color="emerald" label="Saved" />}
        {dirty && <Chip color="amber" label="Unsaved changes" />}

        {!editing && !readOnly && (
          <button
            type="button"
            onClick={onStart}
            className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-primary-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-primary-700"
          >
            <PencilIcon className="h-3.5 w-3.5" />
            Edit trees
          </button>
        )}
      </div>

      {editing && (
        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-2">
          <div className="inline-flex rounded-full bg-neutral-100 p-0.5">
            <button
              type="button"
              onClick={() => addMode && onToggleMode()}
              className={cx(
                'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                !addMode ? 'bg-white text-neutral-800 shadow-sm' : 'text-neutral-500',
              )}
            >
              Exclude
            </button>
            <button
              type="button"
              onClick={() => !addMode && onToggleMode()}
              className={cx(
                'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                addMode ? 'bg-white text-emerald-700 shadow-sm' : 'text-neutral-500',
              )}
            >
              Add tree
            </button>
          </div>

          <div className="flex items-center gap-1">
            <IconAction label="Undo (Ctrl+Z)" onClick={onUndo} disabled={!canUndo}>
              <UndoIcon className="h-4 w-4" />
            </IconAction>
            <IconAction label="Redo" onClick={onRedo} disabled={!canRedo}>
              <RedoIcon className="h-4 w-4" />
            </IconAction>
            <button
              type="button"
              onClick={onReset}
              disabled={!removedCount && !addedCount}
              className="rounded-full px-2.5 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100 disabled:opacity-40"
            >
              Reset
            </button>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-400"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={saving || !dirty}
              className="rounded-full bg-primary-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-700 disabled:opacity-50"
            >
              {saving ? 'Saving…' : `Save ${live.counted} trees`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function IconAction({ label, onClick, disabled, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="rounded-full p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 disabled:opacity-35"
    >
      {children}
    </button>
  );
}

const CHIP_COLORS = {
  cyan: 'border-cyan-200 bg-cyan-50 text-cyan-800',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  neutral: 'border-neutral-200 bg-neutral-50 text-neutral-600',
};

function Chip({ color = 'neutral', label }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full border px-2 py-0.5 font-medium',
        CHIP_COLORS[color],
      )}
    >
      {label}
    </span>
  );
}

/* ------------------------------- overlay -------------------------------- */
const MIN_MARK_SCREEN = 9;

function markRect(x0, y0, x1, y1, minUnits) {
  const w = Math.max(0.5, x1 - x0);
  const h = Math.max(0.5, y1 - y0);
  const dw = Math.max(0, minUnits - w) / 2;
  const dh = Math.max(0, minUnits - h) / 2;
  return { x: x0 - dw, y: y0 - dh, width: w + 2 * dw, height: h + 2 * dh };
}

export function TreeMarks({
  width,
  height,
  detections,
  removedSet,
  editing,
  addMode,
  added,
  drag,
  toggle,
  removeAdded,
}) {
  const { screenPerUnit } = useContext(ViewerScaleContext);
  // Keep the stroke a hairline at every zoom level and never let a small crown
  // collapse into a solid dot at fit view.
  const minUnits = screenPerUnit ? MIN_MARK_SCREEN / screenPerUnit : 0;
  const stroke = screenPerUnit ? 1 / screenPerUnit : 1;
  const dash = screenPerUnit ? `${3 / screenPerUnit} ${2 / screenPerUnit}` : '3 2';
  const ringColor = (det) => {
    if (removedSet.has(det.id)) return '#9ca3af';
    return det.confidence === 'review' ? '#fbbf24' : '#22d3ee';
  };
  const interactive = editing && !addMode;

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
    >
      {detections.map((det) => {
        const isRemoved = removedSet.has(det.id);
        const box = markRect(det.xmin, det.ymin, det.xmax, det.ymax, minUnits);
        return (
          <g key={det.id}>
            <title>
              {(det.confidence === 'review' ? 'Low confidence' : 'Confirmed') +
                ' · ' +
                Math.round((det.score || 0) * 100) +
                '%' +
                (isRemoved ? ' · not counted' : '')}
            </title>
            <rect
              {...box}
              fill="none"
              stroke={ringColor(det)}
              strokeWidth={stroke}
              strokeDasharray={isRemoved ? dash : undefined}
              opacity={isRemoved ? 0.55 : 1}
              className={cx(interactive && 'pointer-events-auto cursor-pointer hover:stroke-white')}
              onPointerDown={(event) => interactive && event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                toggle(det.id);
              }}
            />
          </g>
        );
      })}

      {added.map((box, index) => {
        const rect = markRect(box[0], box[1], box[2], box[3], minUnits);
        return (
          <g key={`added-${index}`}>
            <title>Added by hand · click to remove</title>
            <rect
              {...rect}
              fill="none"
              stroke="#10b981"
              strokeWidth={stroke}
              className={cx(
                interactive ? 'pointer-events-auto cursor-pointer hover:stroke-white' : 'pointer-events-none',
              )}
              onPointerDown={(event) => interactive && event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                removeAdded(index);
              }}
            />
          </g>
        );
      })}

      {drag && (
        <rect
          x={Math.min(drag.x0, drag.x1)}
          y={Math.min(drag.y0, drag.y1)}
          width={Math.max(1, Math.abs(drag.x1 - drag.x0))}
          height={Math.max(1, Math.abs(drag.y1 - drag.y0))}
          fill="rgba(16, 185, 129, 0.14)"
          stroke="#10b981"
          strokeWidth={stroke * 1.5}
          strokeDasharray={dash}
          className="pointer-events-none"
        />
      )}
    </svg>
  );
}
