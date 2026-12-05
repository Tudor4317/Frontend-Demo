/**
 * URL helpers for talking to the backend API.
 *
 * The API returns media paths such as `/api/files/<name>.png`. When the UI
 * and the API share an origin — Vite proxies `/api` during development and
 * FastAPI serves `frontend/dist` in production — those paths can be used
 * as-is. When `VITE_API_BASE_URL` points at another origin, they must be
 * rebased onto that origin, otherwise the browser would request the image
 * from the UI host.
 */

export const DEFAULT_API_BASE_URL = '/api';

/**
 * Normalise the value of `VITE_API_BASE_URL`.
 *
 * - empty            → `/api`
 * - `api` / `api/`   → `/api`
 * - `http://host`    → `http://host/api`
 * - `http://h/api/`  → `http://h/api`
 */
export function normalizeApiBaseUrl(raw) {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) return DEFAULT_API_BASE_URL;

  const withoutTrailingSlash = value.replace(/\/+$/, '') || '/';
  if (withoutTrailingSlash === '/') return DEFAULT_API_BASE_URL;

  if (/^https?:\/\//i.test(withoutTrailingSlash)) {
    try {
      const url = new URL(withoutTrailingSlash);
      // An explicit origin without a path means the default API prefix.
      if (!url.pathname || url.pathname === '/') {
        return `${url.origin}${DEFAULT_API_BASE_URL}`;
      }
      return withoutTrailingSlash;
    } catch {
      return withoutTrailingSlash;
    }
  }

  return withoutTrailingSlash.startsWith('/')
    ? withoutTrailingSlash
    : `/${withoutTrailingSlash}`;
}

const ABSOLUTE_URL_RE = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i;
const INLINE_URL_RE = /^(?:data|blob|file):/i;

/**
 * Resolve an API-relative asset path (e.g. `/api/files/x.png`) for use in
 * `<img src>`. Absolute, protocol-relative and data/blob URLs are returned
 * untouched.
 */
export function resolveApiAssetUrl(path, apiBaseUrl = DEFAULT_API_BASE_URL) {
  if (typeof path !== 'string' || !path) return path;
  if (ABSOLUTE_URL_RE.test(path) || INLINE_URL_RE.test(path)) return path;
  if (!/^https?:\/\//i.test(apiBaseUrl || '')) return path;

  try {
    return new URL(path, new URL(apiBaseUrl).origin).toString();
  } catch {
    return path;
  }
}

const ASSET_KEYS = new Set([
  'processedImageUrl',
  'thumbnailUrl',
  'overlayUrl',
  'currentOverlayUrl',
  'imageUrl',
]);

/**
 * Walk an API response and resolve every image URL it contains. Kept generic
 * because sessions, library images and search matches all embed the same
 * `processedImageUrl` / `thumbnailUrl` fields.
 */
export function resolveApiAssetUrls(value, apiBaseUrl = DEFAULT_API_BASE_URL) {
  if (Array.isArray(value)) {
    return value.map((item) => resolveApiAssetUrls(item, apiBaseUrl));
  }
  if (!value || typeof value !== 'object') return value;
  if (typeof Blob !== 'undefined' && value instanceof Blob) return value;

  const resolved = {};
  for (const [key, child] of Object.entries(value)) {
    resolved[key] = ASSET_KEYS.has(key)
      ? resolveApiAssetUrl(child, apiBaseUrl)
      : resolveApiAssetUrls(child, apiBaseUrl);
  }
  return resolved;
}
