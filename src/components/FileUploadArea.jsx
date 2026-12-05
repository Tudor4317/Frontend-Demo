import { useRef, useState } from 'react';
import Button from './Button.jsx';
import ProgressBar from './ProgressBar.jsx';
import { UploadIcon, FolderIcon, ImageIcon } from './icons.jsx';
import cx from './cx.js';

/**
 * Drag-and-drop / click-to-upload zone supporting a single photo or a folder.
 *
 * Props:
 *  onPhotoSelect:  (file: File) => void
 *  onFolderSelect: (files: File[]) => void
 *  loading:        boolean
 *  progress:       number (0-100 of the whole transfer + analysis job)
 *  stage:          'uploading' | 'processing' | null
 *  detail:         backend phase detail, e.g. "window 63/140"
 *  elapsed:        seconds since the upload started
 */
export default function FileUploadArea({
  onPhotoSelect,
  onFolderSelect,
  loading,
  progress,
  stage,
  detail = '',
  elapsed = 0,
  className,
}) {
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);

  const onDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };
  const onDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };
  const onDrop = async (e) => {
    e.preventDefault();
    setDragOver(false);
    const items = Array.from(e.dataTransfer.items);
    if (items.some((it) => it.kind === 'file')) {
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 1) {
        onFolderSelect?.(files);
      } else if (files.length === 1) {
        onPhotoSelect?.(files[0]);
      }
    }
  };

  const pickPhoto = () => fileInputRef.current?.click();
  const pickFolder = () => folderInputRef.current?.click();

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      onPhotoSelect?.(files[0]);
    }
    e.target.value = null;
  };

  const handleFolderChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      onFolderSelect?.(files);
    }
    e.target.value = null;
  };

  return (
    <div
      className={cx(
        'group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed p-8 text-center transition-all duration-500 sm:p-10',
        className,
        dragOver
          ? 'scale-[1.005] border-primary-500 bg-primary-50/70 shadow-glow'
          : 'border-neutral-300/90 bg-white/60 hover:border-primary-400/80 hover:bg-white/80',
      )}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(40rem 20rem at 50% 0%, rgba(61,107,65,0.08), transparent 70%)',
        }}
      />

      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        disabled={loading}
      />
      <input
        type="file"
        webkitdirectory="true"
        directory="true"
        ref={folderInputRef}
        onChange={handleFolderChange}
        className="hidden"
        disabled={loading}
      />

      <span className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary-100 bg-primary-50 text-primary-700 transition-all duration-500 group-hover:-translate-y-1 group-hover:shadow-glow">
        <UploadIcon className="h-7 w-7" />
        {!loading && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-white text-accent-600 shadow-sm">
            <ImageIcon className="h-3 w-3" />
          </span>
        )}
      </span>

      <p className="text-[15px] font-semibold text-neutral-800">Drop an image or a folder here</p>
      <p className="mb-6 mt-1 text-xs text-neutral-500">
        PNG, JPG and GeoTIFF · up to 100 images per folder
      </p>

      <div className="flex flex-wrap justify-center gap-3">
        <Button
          variant="primary"
          icon={UploadIcon}
          onClick={pickPhoto}
          disabled={loading}
          loading={loading}
        >
          Upload photo
        </Button>
        <Button variant="secondary" icon={FolderIcon} onClick={pickFolder} disabled={loading}>
          Upload folder
        </Button>
      </div>

      {loading && (
        <div className="mt-7 w-full max-w-sm animate-fade-in space-y-2">
          <ProgressBar
            value={progress ?? 0}
            label={stage === 'uploading' ? 'Uploading…' : 'Analysing trees…'}
          />
          <p className="truncate text-center text-[11px] tabular-nums text-neutral-500">
            {stage === 'uploading'
              ? 'Transferring the file to the detector…'
              : `${detail ? `${detail} · ` : ''}${elapsed.toFixed(0)}s elapsed`}
          </p>
        </div>
      )}
    </div>
  );
}
