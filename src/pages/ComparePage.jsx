import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Card, { CardContent, CardHeader } from '../components/Card.jsx';
import Button from '../components/Button.jsx';
import Badge from '../components/Badge.jsx';
import { CompareBarChart, PairBars, SurvivalRing } from '../components/CompareChart.jsx';
import { showToast } from '../components/Toast.jsx';
import {
  compareDataset,
  comparePhotos,
  extractPhotoMetadata,
  fetchLibraryDatasets,
} from '../api/apiClient.js';
import {
  ArrowRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  DownloadIcon,
  GitCompareIcon,
  ImageIcon,
  MapPinIcon,
  PlusIcon,
  RefreshCwIcon,
  TreeIcon,
  UploadIcon,
  WarningIcon,
  XCircleIcon,
} from '../components/icons.jsx';
import cx from '../components/cx.js';
import { useFilePreview } from '../hooks/useFilePreview.js';
import { DEMO_COMPARE_RESULT } from '../demo/demoData.js';

const DEMO_PAIR = {
  past: {
    name: 'North ridge · 2025',
    date: '2025-06-14',
    preview: '/demo/plot-2025-thumb.jpg',
  },
  current: {
    name: 'North ridge · 2026',
    date: '2026-06-02',
    preview: '/demo/plot-2026-thumb.jpg',
  },
};

const MODES = [
  { id: 'photos', label: 'Two photos', hint: 'Upload a past and a current image' },
  { id: 'dataset', label: 'Dataset', hint: 'Compare every library image from two years' },
];

function yearOf(date) {
  return date ? String(date).slice(0, 4) : null;
}

function errorMessage(err) {
  return err?.response?.data?.message || err?.message || 'Something went wrong.';
}

export default function ComparePage() {
  const [mode, setMode] = useState('photos');
  const [result, setResult] = useState(DEMO_COMPARE_RESULT);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const resetResult = () => {
    setResult(null);
    setError(null);
  };

  return (
    <div className="space-y-6">
      <div className="animate-fade-in-down">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary-100 bg-primary-50 text-primary-700">
            <GitCompareIcon className="h-5 w-5" />
          </div>
          <h2 className="text-3xl font-medium tracking-tight text-neutral-900">Compare</h2>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl border border-neutral-200/70 bg-white/70 p-1 shadow-sm backdrop-blur">
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMode(item.id);
                resetResult();
              }}
              className={cx(
                'rounded-lg px-4 py-1.5 text-sm font-medium transition-all duration-300',
                mode === item.id
                  ? 'bg-primary-800 text-primary-50 shadow-sm'
                  : 'text-neutral-500 hover:bg-neutral-900/[0.04] hover:text-neutral-800',
              )}
              title={item.hint}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {mode === 'photos' ? (
        <PhotoCompare
          demoPair={DEMO_PAIR}
          onReset={resetResult}
          onResult={setResult}
          onLoading={setLoading}
          onError={setError}
        />
      ) : (
        <DatasetCompare onResult={setResult} onLoading={setLoading} onError={setError} />
      )}

      {loading && <CompareProgress />}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <XCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Comparison failed</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}
      {result && <ComparisonReport result={result} />}
    </div>
  );
}

/* ------------------------------- Photo mode ------------------------------- */
function PhotoCompare({ demoPair, onResult, onLoading, onError, onReset }) {
  const [past, setPast] = useState(emptySlot());
  const [current, setCurrent] = useState(emptySlot());
  const [compact, setCompact] = useState(Boolean(demoPair));

  const pastPreview = useFilePreview(past.file);
  const currentPreview = useFilePreview(current.file);

  const run = async () => {
    if (!past.file || !current.file) return;
    setCompact(true);
    onLoading(true);
    onError(null);
    onResult(null);
    try {
      const data = await comparePhotos({
        pastFile: past.file,
        currentFile: current.file,
        pastDate: past.date || undefined,
        currentDate: current.date || undefined,
        pastLabel: yearOf(past.date) || 'Past',
        currentLabel: yearOf(current.date) || 'Current',
      });
      onResult(data);
      showToast({
        title: 'Comparison ready',
        message: `${data.missingCount ?? 0} missing tree(s), ${data.plantable?.count ?? 0} plantable spot(s).`,
        type: 'success',
      });
    } catch (err) {
      setCompact(false);
      onError(errorMessage(err));
    } finally {
      onLoading(false);
    }
  };

  const editPhotos = () => {
    setCompact(false);
    onReset?.();
  };

  if (compact) {
    return (
      <div className="animate-fade-in-down flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200/70 bg-white/70 p-3 shadow-card backdrop-blur">
        <CompactSlot
          tone="past"
          label="Past"
          slot={past}
          preview={pastPreview}
          demo={demoPair?.past}
        />
        <CompactSlot
          tone="current"
          label="Current"
          slot={current}
          preview={currentPreview}
          demo={demoPair?.current}
        />
        <Button variant="secondary" size="sm" onClick={editPhotos} className="ml-auto shrink-0">
          Change photos
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <PhotoDropCard
          tone="past"
          title="Past image"
          slot={past}
          preview={pastPreview}
          onChange={setPast}
        />
        <PhotoDropCard
          tone="current"
          title="Current image"
          slot={current}
          preview={currentPreview}
          onChange={setCurrent}
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Button
          variant="primary"
          size="lg"
          icon={GitCompareIcon}
          onClick={run}
          disabled={!past.file || !current.file}
        >
          Compare photos
        </Button>
      </div>
    </div>
  );
}

function CompactSlot({ tone, label, slot, preview, demo }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-neutral-200/70 bg-white px-3 py-2">
      <span
        className={cx(
          'flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg',
          tone === 'past' ? 'bg-primary-50 text-primary-500' : 'bg-accent-50 text-accent-600',
        )}
      >
        {preview?.url || demo?.preview ? (
          <img src={preview?.url || demo?.preview} alt="" className="h-full w-full object-cover" />
        ) : (
          <ImageIcon className="h-4 w-4" />
        )}
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <span
            className={cx(
              'h-1.5 w-1.5 rounded-full',
              tone === 'past' ? 'bg-primary-600' : 'bg-accent-500',
            )}
          />
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
            {label}
          </span>
        </span>
        <span
          className="mt-0.5 block truncate text-xs font-medium text-neutral-700"
          title={slot.file?.name || demo?.name}
        >
          {slot.file?.name || demo?.name || 'No file selected'}
        </span>
        {(slot.date || demo?.date) && (
          <span className="block text-[11px] text-neutral-400">{slot.date || demo?.date}</span>
        )}
      </span>
    </div>
  );
}

function emptySlot() {
  return { file: null, date: '', meta: null, metaLoading: false, metaError: null };
}

function PhotoDropCard({ tone, title, slot, preview, onChange }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const acceptFile = useCallback(
    async (file) => {
      if (!file) return;
      onChange({ ...slot, file, date: slot.date, meta: null, metaLoading: true, metaError: null });
      try {
        const meta = await extractPhotoMetadata(file);
        onChange((previous) => ({
          ...previous,
          file,
          meta,
          metaLoading: false,
          date: previous.date || meta.capture_date || '',
        }));
      } catch (err) {
        onChange((previous) => ({
          ...previous,
          metaLoading: false,
          metaError: errorMessage(err),
        }));
      }
    },
    [onChange, slot],
  );

  // Support both direct values and functional updates (the metadata request
  // resolves after the user may have picked another file).
  const update = (next) => onChange(next);

  const onDrop = (event) => {
    event.preventDefault();
    setDragOver(false);
    acceptFile(event.dataTransfer.files?.[0]);
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className={cx(
              'flex h-7 w-7 items-center justify-center rounded-lg text-white',
              tone === 'past' ? 'bg-primary-700' : 'bg-accent-500',
            )}
          >
            <ImageIcon className="h-4 w-4" />
          </span>
          <h3 className="font-semibold text-neutral-800">{title}</h3>
        </div>
        {slot.file && <Badge variant="success">loaded</Badge>}
      </CardHeader>

      <CardContent className="space-y-3">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setDragOver(false);
          }}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={cx(
            'relative flex min-h-[300px] cursor-pointer items-center justify-center overflow-hidden rounded-xl transition-all',
            preview?.url
              ? 'border border-neutral-200 bg-neutral-100'
              : dragOver
                ? 'border-2 border-dashed border-primary-400 bg-primary-50/60'
                : 'border-2 border-dashed border-neutral-200 bg-neutral-50/60 hover:border-primary-300',
          )}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => event.key === 'Enter' && inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            accept=".tif,.tiff,.png,.jpg,.jpeg,.webp,image/*"
            onChange={(event) => {
              acceptFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          {preview?.loading ? (
            <div className="flex flex-col items-center gap-2 p-6 text-center">
              <RefreshCwIcon className="h-6 w-6 animate-spin text-primary-500" />
              <p className="text-xs text-neutral-500">Rendering preview…</p>
            </div>
          ) : preview?.url ? (
            <div className="relative flex h-[340px] w-full items-center justify-center bg-primary-950/85">
              <img src={preview.url} alt={title} className="h-full w-full object-cover" />
              <span
                className={cx(
                  'absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-sm',
                  tone === 'past' ? 'bg-primary-700/90' : 'bg-accent-600/90',
                )}
              >
                {tone === 'past' ? 'Past' : 'Current'}
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 p-6 text-center">
              <UploadIcon
                className={cx('h-8 w-8', tone === 'past' ? 'text-primary-500' : 'text-accent-500')}
              />
              <p className="text-sm font-medium text-neutral-600">Drop a TIF, PNG or JPG here</p>
              <p className="text-xs text-neutral-400">or click to browse</p>
            </div>
          )}
        </div>

        {preview?.error && <p className="text-xs text-amber-600">{preview.error}</p>}

        {slot.file && (
          <p className="truncate text-xs text-neutral-500">
            {slot.file.name} · {(slot.file.size / (1024 * 1024)).toFixed(1)} MB
          </p>
        )}

        <label className="block">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
            Capture date (optional)
          </span>
          <input
            type="date"
            value={slot.date}
            onClick={(event) => event.stopPropagation()}
            onChange={(event) => update({ ...slot, date: event.target.value })}
            className="block w-full rounded-md border-neutral-300 text-sm shadow-sm focus:border-primary-500 focus:ring-primary-500"
          />
        </label>

        <MetadataHint slot={slot} />
      </CardContent>
    </Card>
  );
}

function MetadataHint({ slot }) {
  if (slot.metaLoading) {
    return (
      <p className="flex items-center gap-2 text-xs text-neutral-500">
        <RefreshCwIcon className="h-3.5 w-3.5 animate-spin" /> Reading EXIF / GeoTIFF metadata…
      </p>
    );
  }
  if (slot.metaError) {
    return <p className="text-xs text-amber-600">Metadata could not be read: {slot.metaError}</p>;
  }
  if (!slot.meta) return null;
  const { capture_date: date, latitude, longitude } = slot.meta;
  if (!date && latitude == null) {
    return (
      <p className="text-xs text-neutral-400">
        No date or GPS found in this file — pick a date above so the report can label the years.
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {date && (
        <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-primary-700">
          <CalendarIcon className="h-3 w-3" /> {date}
        </span>
      )}
      {latitude != null && (
        <span className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-2 py-0.5 text-accent-700">
          <MapPinIcon className="h-3 w-3" /> {Number(latitude).toFixed(5)},{' '}
          {Number(longitude).toFixed(5)}
        </span>
      )}
    </div>
  );
}

/* ------------------------------ Dataset mode ------------------------------ */
function DatasetCompare({ onResult, onLoading, onError }) {
  const [datasets, setDatasets] = useState([]);
  const [loadingDatasets, setLoadingDatasets] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [pastYear, setPastYear] = useState('');
  const [currentYear, setCurrentYear] = useState('');
  const [pastIds, setPastIds] = useState([]);
  const [currentIds, setCurrentIds] = useState([]);

  const load = useCallback(async () => {
    setLoadingDatasets(true);
    setLoadError(null);
    try {
      const data = await fetchLibraryDatasets();
      const years = (data.datasets || []).filter((item) => item.year != null);
      setDatasets(years);
      if (years.length >= 2) {
        const ascending = [...years].sort((a, b) => a.year - b.year);
        setPastYear(String(ascending[0].year));
        setCurrentYear(String(ascending[ascending.length - 1].year));
      } else if (years.length === 1) {
        setPastYear(String(years[0].year));
        setCurrentYear('');
      }
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoadingDatasets(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const datasetFor = (year) => datasets.find((item) => String(item.year) === String(year));

  useEffect(() => {
    setPastIds((datasetFor(pastYear)?.images || []).map((image) => image.id));
  }, [pastYear, datasets]);

  useEffect(() => {
    setCurrentIds((datasetFor(currentYear)?.images || []).map((image) => image.id));
  }, [currentYear, datasets]);

  const toggle = (setter, id) => {
    setter((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
  };

  const run = async () => {
    if (!pastYear || !currentYear || pastYear === currentYear) return;
    onLoading(true);
    onError(null);
    onResult(null);
    try {
      const data = await compareDataset({
        pastYear: Number(pastYear),
        currentYear: Number(currentYear),
        pastIds,
        currentIds,
      });
      onResult(data);
      showToast({
        title: 'Dataset comparison ready',
        message: `${data.missingCount ?? 0} missing tree(s) across ${data.pairs?.length ?? 0} pair(s).`,
        type: 'success',
      });
    } catch (err) {
      onError(errorMessage(err));
    } finally {
      onLoading(false);
    }
  };

  if (loadingDatasets) {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 py-10 text-sm text-neutral-500">
          <RefreshCwIcon className="h-4 w-4 animate-spin" /> Loading library datasets…
        </CardContent>
      </Card>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {loadError}
      </div>
    );
  }

  if (datasets.length < 2) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
          <ImageIcon className="h-10 w-10 text-neutral-300" />
          <div>
            <p className="font-semibold text-neutral-700">Two years of library images are needed</p>
            <p className="mt-1 text-sm text-neutral-500">
              {datasets.length === 1
                ? `Only ${datasets[0].year} has labelled images so far.`
                : 'Save images with a capture date in the workspace, then come back.'}
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl bg-primary-800 px-4 py-2 text-sm font-medium text-primary-50 shadow-sm transition-colors hover:bg-primary-700"
          >
            Open workspace <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <YearPanel
          title="Past dataset"
          tone="past"
          years={datasets}
          year={pastYear}
          onYearChange={setPastYear}
          dataset={datasetFor(pastYear)}
          selectedIds={pastIds}
          onToggle={(id) => toggle(setPastIds, id)}
          disabledYear={currentYear}
        />
        <YearPanel
          title="Current dataset"
          tone="current"
          years={datasets}
          year={currentYear}
          onYearChange={setCurrentYear}
          dataset={datasetFor(currentYear)}
          selectedIds={currentIds}
          onToggle={(id) => toggle(setCurrentIds, id)}
          disabledYear={pastYear}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-neutral-500">
          {pastIds.length} past · {currentIds.length} current image(s) selected.
        </p>
        <Button
          variant="primary"
          size="lg"
          icon={GitCompareIcon}
          onClick={run}
          disabled={
            !pastYear ||
            !currentYear ||
            pastYear === currentYear ||
            !pastIds.length ||
            !currentIds.length
          }
        >
          Compare datasets
        </Button>
      </div>
    </div>
  );
}

function YearPanel({
  title,
  tone,
  years,
  year,
  onYearChange,
  dataset,
  selectedIds,
  onToggle,
  disabledYear,
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold text-neutral-800">{title}</h3>
          <select
            value={year}
            onChange={(event) => onYearChange(event.target.value)}
            className="min-w-[150px] rounded-md border-neutral-300 px-2 py-1 text-sm shadow-sm focus:border-primary-500 focus:ring-primary-500"
          >
            <option value="">Select year</option>
            {years.map((item) => (
              <option
                key={item.year}
                value={item.year}
                disabled={String(item.year) === String(disabledYear)}
              >
                {item.year} · {item.imageCount} image(s)
              </option>
            ))}
          </select>
        </div>
        {dataset && (
          <p className="mt-2 text-xs text-neutral-500">
            {dataset.imageCount} images · {dataset.treeCount} trees detected · {selectedIds.length}{' '}
            selected
          </p>
        )}
      </CardHeader>
      <CardContent className="max-h-[330px] space-y-2 overflow-y-auto">
        {!dataset && <p className="text-sm text-neutral-500">Choose a year to see its images.</p>}
        {dataset?.images?.map((image) => {
          const selected = selectedIds.includes(image.id);
          return (
            <button
              type="button"
              key={image.id}
              onClick={() => onToggle(image.id)}
              className={cx(
                'flex w-full items-center gap-3 rounded-lg border p-2 text-left transition-colors',
                selected
                  ? tone === 'past'
                    ? 'border-primary-200 bg-primary-50/60'
                    : 'border-accent-200 bg-accent-50/60'
                  : 'border-neutral-200 bg-white hover:bg-neutral-50',
              )}
            >
              <span
                className={cx(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded border',
                  selected
                    ? tone === 'past'
                      ? 'border-primary-600 bg-primary-600 text-white'
                      : 'border-accent-600 bg-accent-600 text-white'
                    : 'border-neutral-300 bg-white',
                )}
              >
                {selected && <CheckCircleIcon className="h-3.5 w-3.5" />}
              </span>
              {image.thumbnailUrl ? (
                <img
                  src={image.thumbnailUrl}
                  alt={image.name}
                  className="h-10 w-10 rounded object-cover"
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded bg-neutral-100">
                  <ImageIcon className="h-4 w-4 text-neutral-400" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-neutral-700">
                  {image.name}
                </span>
                <span className="block text-xs text-neutral-500">
                  {image.date || 'no date'} · {image.treeCount ?? '—'} trees
                </span>
              </span>
            </button>
          );
        })}
        {dataset?.images?.length > 0 && (
          <div className="flex gap-3 pt-1 text-xs">
            <button
              type="button"
              className="font-medium text-primary-600"
              onClick={() =>
                dataset.images.forEach(
                  (image) => !selectedIds.includes(image.id) && onToggle(image.id),
                )
              }
            >
              Select all
            </button>
            <button
              type="button"
              className="font-medium text-neutral-500"
              onClick={() => selectedIds.forEach((id) => onToggle(id))}
            >
              Clear
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* -------------------------------- Progress -------------------------------- */
function CompareProgress() {
  const [step, setStep] = useState(0);
  const steps = [
    'Detecting trees in the past image…',
    'Detecting trees in the current image…',
    'Aligning and matching trees…',
    'Drawing the missing-tree overlay…',
  ];
  useEffect(() => {
    const timer = setInterval(() => setStep((value) => (value + 1) % steps.length), 5000);
    return () => clearInterval(timer);
  }, [steps.length]);
  return (
    <Card className="border-primary-100 bg-primary-50/40">
      <CardContent className="flex items-center gap-4 py-5">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-primary-200 border-t-primary-600" />
        <div>
          <p className="text-sm font-semibold text-primary-800">{steps[step]}</p>
          <p className="text-xs text-primary-700/70">
            CPU detection can take up to a minute per image pair.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

/* --------------------------------- Report -------------------------------- */
function ComparisonReport({ result }) {
  const chart = result.chart || {};
  const plantable = result.plantable || {};
  const isDataset = result.mode === 'dataset';
  const pastOverlay = result.overlayUrl;
  const currentOverlay = result.currentOverlayUrl;

  return (
    <div className="space-y-5 animate-slide-up">
      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          icon={TreeIcon}
          label={`Trees · ${result.past?.label || 'past'}`}
          value={result.treesPast}
          tone="primary"
        />
        <StatCard
          icon={TreeIcon}
          label={`Trees · ${result.current?.label || 'current'}`}
          value={result.treesCurrent}
          tone="accent"
        />
        <StatCard
          icon={XCircleIcon}
          label="Missing"
          value={result.missingCount}
          hint={
            isDataset
              ? `within paired images (${result.pairedTreesPast ?? result.treesPast} trees)`
              : result.missingConfidence?.low
                ? `${result.missingConfidence.low} to verify on the overlay`
                : undefined
          }
          tone="danger"
        />
        <StatCard
          icon={PlusIcon}
          label="New trees"
          value={result.newCount ?? 0}
          hint="present now, not last time"
          tone="success"
        />
        <StatCard
          icon={TreeIcon}
          label="Plantable"
          value={plantable.count ?? 0}
          hint={plantable.areaM2 ? `≈ ${plantable.areaM2} m²` : undefined}
          tone="warning"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_210px]">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <GitCompareIcon className="h-5 w-5 text-accent-600" />
              <h3 className="font-semibold text-neutral-800">Trees by year</h3>
              <Badge variant="info" className="ml-auto">
                {result.matchedCount ?? 0} matched
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <CompareBarChart chart={chart} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <h3 className="font-semibold text-neutral-800">Survival</h3>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center gap-1">
            <SurvivalRing
              rate={result.survivalRate}
              matched={result.matchedCount}
              total={result.pairedTreesPast ?? result.treesPast}
            />
            {isDataset && result.coverage != null && result.coverage < 1 && (
              <p className="text-center text-[11px] text-neutral-400">
                {Math.round(result.coverage * 100)}% of last year&apos;s trees were in paired images
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {isDataset && result.pairs?.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-accent-600" />
              <h3 className="font-semibold text-neutral-800">Per-image breakdown</h3>
              <Badge className="ml-auto">{result.pairs.length} pairs</Badge>
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 lg:grid-cols-2">
            <PairBars pairs={result.pairs} />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-500">
                    <th className="py-2 pr-2 font-medium">Past</th>
                    <th className="py-2 pr-2 font-medium">Now</th>
                    <th className="py-2 pr-2 text-right font-medium">Trees</th>
                    <th className="py-2 pl-2 text-right font-medium">Missing</th>
                  </tr>
                </thead>
                <tbody>
                  {result.pairs.map((pair, index) => (
                    <tr
                      key={`${pair.past?.name}-${index}`}
                      className="border-b border-neutral-100 last:border-0"
                    >
                      <td
                        className="max-w-[150px] truncate py-2 pr-2 text-neutral-600"
                        title={pair.past?.name}
                      >
                        {pair.past?.name}
                      </td>
                      <td
                        className="max-w-[150px] truncate py-2 pr-2 text-neutral-600"
                        title={pair.current?.name}
                      >
                        {pair.current?.name}
                      </td>
                      <td className="py-2 pr-2 text-right text-neutral-700">
                        {pair.treesPast} → {pair.treesCurrent}
                      </td>
                      <td
                        className={cx(
                          'py-2 pl-2 text-right font-semibold',
                          pair.missingCount > 0 ? 'text-red-600' : 'text-primary-700',
                        )}
                      >
                        {pair.missingCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {isDataset && (result.unpaired?.past?.length > 0 || result.unpaired?.current?.length > 0) && (
        <div className="rounded-xl border border-neutral-200 bg-white p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-neutral-800">
            <WarningIcon className="h-4 w-4 text-amber-500" /> Images without a match
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            These images had no partner in the other year, so their trees are counted but not
            compared.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {['past', 'current'].map((side) => (
              <div key={side}>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
                  {side}
                </p>
                <ul className="mt-1 space-y-1 text-xs text-neutral-600">
                  {(result.unpaired?.[side] || []).map((entry) => (
                    <li key={entry.name} className="flex items-center justify-between gap-2">
                      <span className="truncate">{entry.name}</span>
                      <span className="shrink-0 text-neutral-400">{entry.treeCount} trees</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <ImageIcon className="h-5 w-5 text-accent-600" />
            <h3 className="font-semibold text-neutral-800">Comparison map</h3>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              {pastOverlay && (
                <a
                  href={pastOverlay}
                  download
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  <DownloadIcon className="h-3.5 w-3.5" /> Past
                </a>
              )}
              {currentOverlay && (
                <a
                  href={currentOverlay}
                  download
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  <DownloadIcon className="h-3.5 w-3.5" /> Missing
                </a>
              )}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary-600" /> trees detected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> missing from the older survey
            </span>
            {!isDataset && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> plantable gap
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {pastOverlay || currentOverlay ? (
            <div className={cx('grid gap-4', currentOverlay ? 'lg:grid-cols-2' : '')}>
              {pastOverlay && (
                <figure className="min-w-0">
                  <figcaption className="mb-2 flex min-w-0 items-center gap-2 text-xs font-semibold text-neutral-600">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary-600" />
                    <span className="truncate" title={result.past?.label}>
                      {result.past?.label || 'Older image'} · all detected trees
                    </span>
                  </figcaption>
                  <a
                    href={pastOverlay}
                    target="_blank"
                    rel="noreferrer"
                    title="Open at full resolution"
                  >
                    <img
                      src={pastOverlay}
                      alt="All trees detected in the older image"
                      className="w-full cursor-zoom-in rounded-lg border border-neutral-200 bg-neutral-50 object-contain transition hover:border-primary-300"
                      style={{ maxHeight: 560 }}
                    />
                  </a>
                </figure>
              )}
              {currentOverlay && (
                <figure className="min-w-0">
                  <figcaption className="mb-2 flex min-w-0 items-center gap-2 text-xs font-semibold text-neutral-600">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-500" />
                    <span className="truncate" title={result.current?.label}>
                      {result.current?.label || 'Newer image'} · missing trees in red
                    </span>
                  </figcaption>
                  <a
                    href={currentOverlay}
                    target="_blank"
                    rel="noreferrer"
                    title="Open at full resolution"
                  >
                    <img
                      src={currentOverlay}
                      alt="Missing trees circled in red on the newer image"
                      className="w-full cursor-zoom-in rounded-lg border border-neutral-200 bg-neutral-50 object-contain transition hover:border-primary-300"
                      style={{ maxHeight: 560 }}
                    />
                  </a>
                </figure>
              )}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-neutral-500">No overlay was generated.</p>
          )}
        </CardContent>
      </Card>

      <div className="stagger grid gap-5 lg:grid-cols-2">
        <SpotList
          title="Missing trees"
          count={result.missingCount}
          spots={result.missing}
          empty="No missing trees detected in the matched area."
          tone="danger"
        />
        <SpotList
          title="Plantable spots"
          count={plantable.count}
          spots={plantable.spots}
          empty="No free planting spots found with the current clearance."
          tone="warning"
          extra={
            plantable.areaM2
              ? `Estimated area ≈ ${plantable.areaM2} m² (${plantable.gapCount} open gaps + ${plantable.replantCount} replant spots).`
              : `${plantable.gapCount ?? 0} open gaps + ${plantable.replantCount ?? 0} replant spots.`
          }
        />
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, hint, tone = 'primary' }) {
  const tones = {
    primary: 'bg-primary-50 text-primary-700',
    accent: 'bg-accent-50 text-accent-700',
    success: 'bg-primary-50 text-primary-600',
    danger: 'bg-red-50 text-red-600',
    warning: 'bg-accent-50 text-accent-700',
  };
  return (
    <Card className="hover-lift hover:border-primary-200">
      <CardContent className="flex items-start gap-3 py-4">
        <span
          className={cx(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/60',
            tones[tone],
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase leading-snug tracking-[0.08em] text-neutral-500">
            {label}
          </p>
          <p className="mt-1 font-display text-[28px] font-medium leading-none text-neutral-900">
            {value ?? '—'}
          </p>
          {hint && <p className="mt-1 text-xs leading-snug text-neutral-500">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

const CONFIDENCE_STYLE = {
  high: { dot: 'bg-red-500', badge: 'bg-red-50 text-red-600', label: 'no nearby tree' },
  medium: { dot: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700', label: 'likely gone' },
  low: { dot: 'bg-neutral-400', badge: 'bg-neutral-100 text-neutral-500', label: 'ambiguous' },
};

function SpotList({ title, count, spots, empty, tone, extra }) {
  const [expanded, setExpanded] = useState(false);
  const all = spots || [];
  const items = all.slice(0, expanded ? all.length : 10);
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-neutral-800">{title}</h3>
          <Badge variant={tone === 'danger' ? 'error' : 'warning'} className="ml-auto">
            {count ?? 0}
          </Badge>
        </div>
        {extra && <p className="mt-1 text-xs text-neutral-500">{extra}</p>}
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-neutral-500">{empty}</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {items.map((spot, index) => {
              const confidence = CONFIDENCE_STYLE[spot.confidence];
              return (
                <li
                  key={`${spot.x}-${spot.y}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-lg bg-neutral-50 px-3 py-2"
                >
                  <span className="flex min-w-0 items-center gap-2 text-neutral-600">
                    <span
                      className={cx(
                        'h-2 w-2 shrink-0 rounded-full',
                        confidence?.dot || (tone === 'danger' ? 'bg-red-500' : 'bg-amber-500'),
                      )}
                    />
                    <span className="truncate">
                      {spot.lat != null && spot.lon != null
                        ? `${Number(spot.lat).toFixed(6)}, ${Number(spot.lon).toFixed(6)}`
                        : `pixel ${Math.round(spot.x)}, ${Math.round(spot.y)}`}
                    </span>
                    {spot.pair && (
                      <span className="max-w-[130px] truncate text-[10px] text-neutral-400">
                        {spot.pair}
                      </span>
                    )}
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-xs text-neutral-400">
                    {confidence ? (
                      <span
                        className={cx(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          confidence.badge,
                        )}
                      >
                        {confidence.label}
                      </span>
                    ) : (
                      <span>
                        {spot.reason === 'replant'
                          ? 'replant'
                          : spot.reason === 'gap'
                            ? 'open gap'
                            : `score ${spot.score ?? '—'}`}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
            {all.length > items.length && (
              <li>
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="text-xs font-medium text-primary-700 hover:underline"
                >
                  Show all {all.length} locations
                </button>
              </li>
            )}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
