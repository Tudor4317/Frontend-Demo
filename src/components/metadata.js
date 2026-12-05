/**
 * Detection metadata, trimmed for the UI.
 *
 * The API returns the detector summary followed by fusion statistics and raw
 * photo fields. The result screen only needs the five numbers that describe
 * what was found, so everything after `model` is dropped. Confidence is stored
 * as a 0–1 fraction and shown as a real percentage.
 */
export const DETECTION_KEYS = [
  'treeCount',
  'imageWidth',
  'imageHeight',
  'averageConfidence',
  'model',
];

export function detectionMetadata(metadata) {
  if (!metadata) return {};
  const out = {};

  if (metadata.treeCount != null) out.treeCount = metadata.treeCount;
  if (metadata.imageWidth != null) out.imageWidth = metadata.imageWidth;
  if (metadata.imageHeight != null) out.imageHeight = metadata.imageHeight;

  const raw = metadata.averageConfidence;
  if (raw != null && raw !== '') {
    const value = Number(raw);
    if (Number.isFinite(value)) {
      const percent = value <= 1 ? value * 100 : value;
      out.averageConfidence = `${percent.toFixed(2)}%`;
    }
  }

  out.model = metadata.model || 'DeepForest + vegetation fusion';
  return out;
}

export default detectionMetadata;
