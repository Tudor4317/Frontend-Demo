import { useEffect, useState } from 'react';
import UTIF from 'utif';

const isTiff = (file) => {
  const name = (file?.name || '').toLowerCase();
  return /\.(tif|tiff)$/.test(name) || file?.type === 'image/tiff';
};

const EMPTY = { url: null, loading: false, error: null };

/**
 * Turn a selected file into something the browser can draw.
 *
 * PNG/JPG/WebP can be shown straight from an object URL. GeoTIFFs cannot be
 * decoded by browsers, so they are decoded with UTIF and flattened to a small
 * JPEG — enough for a client-side preview before the file is uploaded.
 */
export async function createFilePreview(file, { maxSide = 1400 } = {}) {
  if (!file) return null;

  if (!isTiff(file)) {
    return { url: URL.createObjectURL(file), revoke: true };
  }

  const buffer = await file.arrayBuffer();
  const ifds = UTIF.decode(buffer);
  if (!ifds?.length) throw new Error('No image data found in this TIFF.');

  const ifd = ifds[0];
  UTIF.decodeImage(buffer, ifd);
  const width = ifd.width;
  const height = ifd.height;
  if (!width || !height) throw new Error('Could not read the TIFF dimensions.');

  const rgba = UTIF.toRGBA8(ifd);
  const source = document.createElement('canvas');
  source.width = width;
  source.height = height;
  const sourceCtx = source.getContext('2d');
  if (!sourceCtx) throw new Error('Canvas is not available in this browser.');

  const pixels = new Uint8ClampedArray(rgba.length);
  pixels.set(rgba);
  sourceCtx.putImageData(new ImageData(pixels, width, height), 0, 0);

  const scale = Math.min(1, maxSide / Math.max(width, height));
  let canvas = source;
  if (scale < 1) {
    canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  }

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86));
  if (!blob) throw new Error('Could not render a preview for this TIFF.');

  return { url: URL.createObjectURL(blob), revoke: true };
}

/**
 * React hook wrapper: owns the preview URL lifecycle for one file.
 */
export function useFilePreview(file, maxSide = 1400) {
  const [state, setState] = useState(EMPTY);

  useEffect(() => {
    if (!file) {
      setState(EMPTY);
      return undefined;
    }

    let cancelled = false;
    let createdUrl = null;
    setState({ url: null, loading: true, error: null });

    createFilePreview(file, { maxSide })
      .then((preview) => {
        createdUrl = preview?.url || null;
        if (cancelled) {
          if (createdUrl) URL.revokeObjectURL(createdUrl);
          return;
        }
        setState({ url: createdUrl, loading: false, error: null });
      })
      .catch((err) => {
        if (cancelled) return;
        setState({ url: null, loading: false, error: err?.message || 'Preview unavailable.' });
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [file, maxSide]);

  return state;
}

export default useFilePreview;
