import { useEffect, useMemo, useRef, useState } from 'react';
import {
  saveImage,
  fetchLibraryImages,
  searchImages,
  downloadImageBlob,
  exportTreesBlob,
  extractPhotoMetadata,
} from '../api/apiClient.js';
import Card, { CardContent, CardHeader } from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import Badge from '../components/Badge.jsx';
import TreeEditor from '../components/TreeEditor.jsx';
import { showToast } from '../components/Toast.jsx';
import {
  CalendarIcon,
  ChevronsUpDownIcon,
  DownloadIcon,
  ImageIcon,
  MapPinIcon,
  MinimizeIcon,
  PencilIcon,
  RefreshCwIcon,
  SearchIcon,
  UploadIcon,
  XIcon,
} from '../components/icons.jsx';
import cx from '../components/cx.js';
import { useFilePreview } from '../hooks/useFilePreview.js';

/**
 * Library building blocks used by the workspace: the photo upload form, the
 * saved-image grid, the tree editor modal, and the RAG search chat.
 */
const COLLAPSED_COUNT = 6;

/**
 * The year a library photo belongs to: the capture date when the file (or the
 * user) provided one, otherwise no year. The library is grouped into one
 * section per year so photos from 2025, 2026, … stay together.
 */
function imageYear(image) {
  const raw =
    image?.captureDate ||
    image?.date ||
    image?.metadata?.captureDate ||
    image?.metadata?.capture_date;
  if (raw == null || raw === '') return null;
  const match = String(raw).match(/(?:19|20)\d{2}/);
  return match ? Number(match[0]) : null;
}

function groupImagesByYear(images) {
  const groups = new Map();
  for (const image of images) {
    const year = imageYear(image);
    const key = year == null ? 'undated' : String(year);
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        year,
        label: year == null ? 'Undated' : String(year),
        images: [],
      });
    }
    groups.get(key).images.push(image);
  }
  return [...groups.values()].sort((a, b) => {
    if (a.year == null) return 1;
    if (b.year == null) return -1;
    return b.year - a.year;
  });
}

/* ----------------------------- Add a photo ------------------------------ */
const stripExtension = (filename) => filename.replace(/\.[^.]+$/, '') || filename;

export function SaveImageForm({ onSaved }) {
  const inputRef = useRef(null);
  const metaRequest = useRef(0);

  const [file, setFile] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [meta, setMeta] = useState(null);
  const [metaLoading, setMetaLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const preview = useFilePreview(file);

  const openPicker = () => inputRef.current?.click();

  const acceptFile = async (chosen) => {
    if (!chosen) return;
    setFile(chosen);
    setError(null);
    setMeta(null);
    setMetaLoading(true);
    setName((current) => current.trim() || stripExtension(chosen.name));

    const request = metaRequest.current + 1;
    metaRequest.current = request;
    try {
      const data = await extractPhotoMetadata(chosen);
      if (metaRequest.current === request) setMeta(data);
    } catch {
      // Date/GPS are a bonus; the image still saves without them.
    } finally {
      if (metaRequest.current === request) setMetaLoading(false);
    }
  };

  const onDrop = (event) => {
    event.preventDefault();
    acceptFile(event.dataTransfer.files?.[0]);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!file) return openPicker();
    if (!name.trim()) return setError('Please enter a name for this photo.');

    setLoading(true);
    setError(null);
    try {
      await saveImage({ file, name: name.trim(), description: description.trim() });
      showToast({
        title: 'Saved',
        message: `"${name.trim()}" was added to the library.`,
        type: 'success',
      });
      setFile(null);
      setName('');
      setDescription('');
      setMeta(null);
      onSaved?.();
    } catch (err) {
      setError(
        err?.response?.data?.detail || err?.response?.data?.message || 'Could not save the image.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept=".tif,.tiff,.png,.jpg,.jpeg,.webp,.bmp,image/*"
        onChange={(event) => {
          acceptFile(event.target.files?.[0]);
          event.target.value = '';
        }}
        className="hidden"
        disabled={loading}
      />

      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
        onClick={openPicker}
        className={cx(
          'relative cursor-pointer overflow-hidden rounded-2xl border border-dashed transition-all duration-300',
          file
            ? 'border-neutral-200/80 bg-white'
            : 'border-neutral-300/90 bg-white/40 hover:border-primary-400/80 hover:bg-white/70',
        )}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => event.key === 'Enter' && openPicker()}
      >
        {file ? (
          <div className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
            <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl bg-neutral-100 sm:h-24 sm:w-36">
              {preview.url ? (
                <img src={preview.url} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-neutral-400">
                  <ImageIcon className="h-6 w-6" />
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-neutral-800" title={file.name}>
                {file.name}
              </p>
              <p className="mt-0.5 text-xs text-neutral-500">Click to choose a different photo</p>
              <DetectedMeta meta={meta} loading={metaLoading} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 px-5 py-7 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary-100 bg-primary-50 text-primary-700">
              <UploadIcon className="h-5 w-5" />
            </span>
            <p className="text-sm font-medium text-neutral-700">Drop a photo here</p>
            <p className="text-xs text-neutral-500">
              PNG, JPG or GeoTIFF · date and coordinates are read automatically
            </p>
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={UploadIcon}
              className="mt-1"
              onClick={(event) => {
                event.stopPropagation();
                openPicker();
              }}
            >
              Upload photo
            </Button>
          </div>
        )}
      </div>

      {file && (
        <div className="animate-fade-in space-y-3">
          <Input
            label="Name"
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Riverside stand"
            disabled={loading}
          />

          <label className="block">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.09em] text-neutral-500">
              Description
            </span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={2}
              placeholder="Optional notes for your library…"
              disabled={loading}
              className="block w-full px-3.5 py-2.5"
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <Button
            type="submit"
            variant="primary"
            loading={loading}
            disabled={loading || !name.trim()}
            className="w-full"
          >
            Add to library
          </Button>
        </div>
      )}

      {!file && error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}

function DetectedMeta({ meta, loading }) {
  if (loading) {
    return (
      <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-neutral-500">
        <RefreshCwIcon className="h-3 w-3 animate-spin" /> Reading date and coordinates…
      </p>
    );
  }
  if (!meta) return null;

  const date = meta.capture_date;
  const hasCoords = meta.latitude != null && meta.longitude != null;
  if (!date && !hasCoords) {
    return (
      <p className="mt-1.5 text-[11px] text-neutral-400">No date or GPS found in this file.</p>
    );
  }

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
      {date && (
        <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-primary-700">
          <CalendarIcon className="h-3 w-3" /> {date}
        </span>
      )}
      {hasCoords && (
        <span className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-2 py-0.5 text-accent-700">
          <MapPinIcon className="h-3 w-3" />
          {Number(meta.latitude).toFixed(5)}, {Number(meta.longitude).toFixed(5)}
        </span>
      )}
    </div>
  );
}

/* ------------------------------ Saved grid ------------------------------ */
export function SavedImages({ refreshKey, onEdit, onRefresh, onLoaded, className, bare = false }) {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await fetchLibraryImages();
        if (!cancelled) {
          const next = data.images || [];
          setImages(next);
          onLoaded?.(next.length);
        }
      } catch {
        if (!cancelled) {
          showToast({ title: 'Error', message: 'Could not load the library.', type: 'error' });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey, onLoaded]);

  const sortedImages = useMemo(
    () => groupImagesByYear(images).flatMap((group) => group.images),
    [images],
  );
  const collapsible = sortedImages.length > COLLAPSED_COUNT;
  const shown = expanded ? sortedImages : sortedImages.slice(0, COLLAPSED_COUNT);

  const headerContent = (
    <>
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-primary-100 bg-primary-50 text-primary-700">
          <ImageIcon className="h-4 w-4" />
        </span>
        <h3 className="text-lg font-medium text-neutral-900">Saved images</h3>
        <Badge variant="info">{images.length}</Badge>
      </div>

      <div className="ml-auto flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
        <button
          type="button"
          onClick={onRefresh}
          title="Refresh the library"
          aria-label="Refresh the library"
          className="rounded-lg p-2 text-neutral-500 transition-colors hover:bg-neutral-900/[0.05] hover:text-neutral-800"
        >
          <RefreshCwIcon className="h-4 w-4" />
        </button>
        {collapsible && (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300/80 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:border-primary-400 hover:text-primary-800"
          >
            {expanded ? (
              <>
                <MinimizeIcon className="h-3.5 w-3.5" />
                Collapse
              </>
            ) : (
              <>
                <ChevronsUpDownIcon className="h-3.5 w-3.5" />
                Show all {images.length}
              </>
            )}
          </button>
        )}
      </div>
    </>
  );

  const bodyContent = (
    <>
      {loading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <div
              key={key}
              className="h-64 animate-pulse rounded-xl border border-neutral-200 bg-neutral-100"
            />
          ))}
        </div>
      )}

      {!loading && images.length === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-neutral-300 bg-neutral-50/60 px-6 py-12 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-accent-600 shadow-sm">
            <ImageIcon className="h-6 w-6" />
          </span>
          <p className="text-sm font-semibold text-neutral-800">Your library is empty</p>
          <p className="mt-1 max-w-sm text-xs text-neutral-500">
            Upload a photo above to add one to the library.
          </p>
        </div>
      )}

      {!loading && images.length > 0 && (
        <>
          <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {shown.map((image) => (
              <LibraryImageCard key={image.id} image={image} onEdit={onEdit} />
            ))}
          </div>

          {collapsible && (
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={() => setExpanded((value) => !value)}
                className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 shadow-sm transition-colors hover:border-primary-300 hover:text-primary-700"
              >
                {expanded ? 'Show less' : `Show all ${images.length} images`}
              </button>
            </div>
          )}
        </>
      )}
    </>
  );

  if (bare) {
    return (
      <div className={cx('flex flex-col', className)}>
        <div className="flex flex-wrap items-center gap-2">{headerContent}</div>
        <div className="mt-4 flex flex-1 flex-col">{bodyContent}</div>
      </div>
    );
  }

  return (
    <Card className={cx('flex flex-col overflow-hidden', className)}>
      <CardHeader className="flex flex-wrap items-center gap-2">{headerContent}</CardHeader>
      <CardContent className="flex flex-1 flex-col">{bodyContent}</CardContent>
    </Card>
  );
}

/* ---------------------------- Edit modal -------------------------------- */
export function EditTreesModal({ image, onClose, onSaved }) {
  const [dirty, setDirty] = useState(false);

  const requestClose = () => {
    if (dirty && !window.confirm('Discard the unsaved tree edits?')) return;
    onClose();
  };

  // The editor handles Esc itself: the first press cancels the review, the
  // next one (nothing left to discard) closes the modal.
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape' && !dirty) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dirty, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-neutral-900/60 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit trees on ${image.name}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div className="mx-auto w-full max-w-6xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start gap-3 border-b border-neutral-100 px-5 py-4">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-semibold text-neutral-900">Edit trees</h3>
            <p className="truncate text-xs text-neutral-500">{image.name}</p>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close the editor"
            className="rounded-full p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5">
          <TreeEditor
            target={{ kind: 'image', id: image.id }}
            fallbackImageUrl={image.processedImageUrl}
            alt={image.name}
            initialEditing
            onSaved={onSaved}
            onDirtyChange={setDirty}
          />
        </div>
      </div>
    </div>
  );
}

/* --------------------------- Semantic search --------------------------- */
export function LibrarySearch({ onEdit, bare = false, className, imageCount }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searchedQuery, setSearchedQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const runSearch = async (event) => {
    event?.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);
    try {
      const res = await searchImages(trimmed);
      setResults(res.matches || []);
      setSearchedQuery(trimmed);
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.message ||
          'Search failed. Please try again.',
      );
      setResults([]);
      setSearchedQuery(trimmed);
    } finally {
      setLoading(false);
    }
  };

  const hasSearched = searchedQuery !== '';

  const body = (
    <>
      <form onSubmit={runSearch} className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your library…"
            className="block w-full py-2.5 pl-9 pr-3"
          />
        </div>
        <Button type="submit" variant="primary" disabled={loading || !query.trim()}>
          Search
        </Button>
      </form>

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
        {loading ? (
          <p className="flex items-center gap-2 text-sm text-neutral-500">
            <span className="flex gap-1">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary-400 [animation-delay:-0.2s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary-400 [animation-delay:-0.1s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary-400" />
            </span>
            Searching the library…
          </p>
        ) : error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : !hasSearched ? (
          <div className="rounded-2xl border border-dashed border-primary-200/80 bg-primary-50/30 px-4 py-6 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-primary-100 bg-white text-primary-700 shadow-sm">
              <SearchIcon className="h-4 w-4" />
            </span>
            <p className="mt-3 text-sm font-medium text-neutral-800">Semantic search</p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-500">
              Describe a place, species, date or tree count. Results are ranked by meaning, so the
              whole library stays searchable as it grows.
            </p>
            {imageCount != null && (
              <p className="mt-2 text-[11px] font-medium text-primary-700">
                {imageCount} image{imageCount === 1 ? '' : 's'} indexed
              </p>
            )}
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 px-4 py-6 text-center">
            <p className="text-sm font-medium text-neutral-700">No matches</p>
            <p className="mt-1 text-xs text-neutral-500">
              Nothing matched “{searchedQuery}”. Try a place, date or tree count.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-[11px] text-neutral-500">
              {results.length} match{results.length === 1 ? '' : 'es'} for “{searchedQuery}”
            </p>
            {results.map((image) => (
              <LibraryImageCard key={image.id} image={image} onEdit={onEdit} compact />
            ))}
          </div>
        )}
      </div>
    </>
  );

  if (bare) {
    return <div className={cx('flex min-h-[360px] flex-col p-4 sm:p-5', className)}>{body}</div>;
  }

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-primary-100 bg-primary-50 text-primary-700">
            <SearchIcon className="h-4 w-4" />
          </span>
          <h3 className="text-lg font-medium text-neutral-900">Search the library</h3>
        </div>
      </CardHeader>
      <CardContent className="flex min-h-[360px] flex-1 flex-col">{body}</CardContent>
    </Card>
  );
}

/* --------------------------- Tree coordinates --------------------------- */
function TreeExportLinks({ image, compact }) {
  const [busy, setBusy] = useState(null);

  const download = async (format) => {
    setBusy(format);
    try {
      const blob = await exportTreesBlob({ imageId: image.id }, format);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${image.name || image.id}_trees.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      showToast({
        title: 'Export failed',
        message: 'Could not build the tree coordinate file.',
        type: 'error',
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={cx('flex items-center gap-2', compact ? 'text-[11px]' : 'text-xs')}>
      <span className="text-neutral-400">Coordinates</span>
      <button
        type="button"
        onClick={() => download('csv')}
        disabled={busy != null}
        className="rounded-lg border border-neutral-300/80 px-2 py-0.5 font-medium text-neutral-700 transition-colors hover:border-primary-400 hover:text-primary-800 disabled:opacity-60"
      >
        {busy === 'csv' ? '…' : 'CSV'}
      </button>
      <button
        type="button"
        onClick={() => download('geojson')}
        disabled={busy != null}
        className="rounded-lg border border-neutral-300/80 px-2 py-0.5 font-medium text-neutral-700 transition-colors hover:border-primary-400 hover:text-primary-800 disabled:opacity-60"
      >
        {busy === 'geojson' ? '…' : 'GeoJSON'}
      </button>
    </div>
  );
}

/* --------------------------- Shared image card --------------------------- */
function LibraryImageCard({ image, onEdit, compact = false }) {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await downloadImageBlob(image.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${image.name || image.id}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      showToast({
        title: 'Download failed',
        message: 'Could not download the image.',
        type: 'error',
      });
    } finally {
      setDownloading(false);
    }
  };

  const coords =
    image.latitude != null && image.longitude != null
      ? `${Number(image.latitude).toFixed(4)}, ${Number(image.longitude).toFixed(4)}`
      : null;
  const edited = Boolean((image.metadata || {}).treeEdits);
  const preview = image.thumbnailUrl || image.processedImageUrl;

  return (
    <div className="group hover-lift flex flex-col overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-card hover:border-primary-200 hover:shadow-cardHover">
      <div
        className={cx(
          'relative w-full overflow-hidden bg-neutral-100',
          compact ? 'h-32' : 'aspect-[16/10]',
        )}
      >
        {preview ? (
          <img
            src={preview}
            alt={image.name}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-neutral-400">
            <ImageIcon className="h-8 w-8" />
          </div>
        )}

        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {image.treeCount != null && (
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-primary-800 shadow-sm backdrop-blur">
              {image.treeCount} trees
            </span>
          )}
          {edited && (
            <span className="rounded-full bg-accent-700/90 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              Edited
            </span>
          )}
          {image.score != null && (
            <span className="rounded-full bg-neutral-900/75 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              {Math.round(image.score * 100)}% match
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-neutral-800">{image.name}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-neutral-500">
              {image.date && (
                <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-1.5 py-0.5 font-medium text-neutral-600">
                  <CalendarIcon className="h-3 w-3" /> {image.date}
                </span>
              )}
              {coords && (
                <span className="inline-flex items-center gap-1">
                  <MapPinIcon className="h-3 w-3" /> {coords}
                </span>
              )}
            </div>
          </div>
          {onEdit && (
            <Button
              variant="secondary"
              size="sm"
              icon={PencilIcon}
              onClick={() => onEdit(image)}
              className="shrink-0"
            >
              Edit
            </Button>
          )}
        </div>

        {!compact && image.description && (
          <p className="line-clamp-2 text-xs text-neutral-600">{image.description}</p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-300/80 px-2 py-0.5 text-[11px] font-medium text-neutral-700 transition-colors hover:border-primary-400 hover:text-primary-800 disabled:opacity-60"
          >
            <DownloadIcon className="h-3 w-3" />
            {downloading ? 'Saving…' : 'Download'}
          </button>
          {image.treeCount > 0 && <TreeExportLinks image={image} compact />}
        </div>
      </div>
    </div>
  );
}
