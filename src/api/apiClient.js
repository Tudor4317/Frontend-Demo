import axios from 'axios';

import { normalizeApiBaseUrl, resolveApiAssetUrls } from './urls.js';
import { demoAdapter } from '../demo/demoServer.js';

/**
 * Base URL for every API request.
 *
 * Defaults to `/api`, i.e. "same origin as the UI":
 *  - development: Vite proxies `/api` (and `/auth`) to `BACKEND_URL`
 *    (default http://127.0.0.1:3000)
 *  - production: FastAPI serves `frontend/dist` on the same origin
 *
 * Set `VITE_API_BASE_URL` to an absolute URL (e.g.
 * `http://127.0.0.1:3000/api`) only when the UI is hosted on a different
 * origin than the API. The response interceptor below then also rebases the
 * relative `processedImageUrl` / `thumbnailUrl` values onto that origin.
 */
export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
});

// This build is a frontend-only demo: every request is answered locally.
apiClient.defaults.adapter = demoAdapter;

// Detection runs on the CPU and big rasters take minutes, so uploads that
// trigger inference must not be aborted by the default 60s socket timeout.
const UPLOAD_TIMEOUT_MS = 20 * 60 * 1000;

/**
 * Attach the JWT token (if present) to every outgoing request.
 */
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

/**
 * Response handling:
 *  - rebase relative image URLs when the API lives on another origin
 *  - a 401 means the token is invalid/expired — clear auth state
 */
apiClient.interceptors.response.use(
  (response) => {
    const isBlob =
      response.config?.responseType === 'blob' ||
      (typeof Blob !== 'undefined' && response.data instanceof Blob);

    if (!isBlob && response.data && typeof response.data === 'object') {
      response.data = resolveApiAssetUrls(response.data, API_BASE_URL);
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(error);
  },
);

/** -------------------- Auth API -------------------- */

/**
 * @param {Object} payload
 * @param {string} payload.name
 * @param {string} payload.email
 * @param {string} payload.password
 * @returns {Promise<{ token: string, user: Object }>}
 */
export const signup = async (payload) => {
  const { data } = await apiClient.post('/auth/signup', payload);
  return data;
};

/**
 * @param {Object} payload
 * @param {string} payload.email
 * @param {string} payload.password
 * @returns {Promise<{ token: string, user: Object }>}
 */
export const login = async (payload) => {
  const { data } = await apiClient.post('/auth/login', payload);
  return data;
};

/**
 * @returns {Promise<{ user: Object }>}
 */
export const fetchCurrentUser = async () => {
  const { data } = await apiClient.get('/auth/me');
  return data;
};

/** -------------------- Upload / Session API -------------------- */

/**
 * Upload a single photo.
 * @param {File} file
 * @returns {Promise<Object>}  - { id, originalName, processedImageUrl, metadata, createdAt }
 */
export const uploadPhoto = async (file, { onUploadProgress, jobId } = {}) => {
  const form = new FormData();
  form.append('file', file);
  if (jobId) form.append('jobId', jobId);

  const { data } = await apiClient.post('/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    responseType: 'json',
    timeout: UPLOAD_TIMEOUT_MS,
    onUploadProgress,
  });
  return data;
};

/**
 * Upload an entire folder of photos.
 * @param {File[]} files
 * @returns {Promise<Object>} - { id, originalName, processedImageUrl, metadata, createdAt }
 */
export const uploadFolder = async (files, { onUploadProgress, jobId } = {}) => {
  const form = new FormData();
  // Some backends accept multiple files under the same key
  files.forEach((f) => form.append('folder', f));
  if (jobId) form.append('jobId', jobId);

  const { data } = await apiClient.post('/upload-folder', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    responseType: 'json',
    timeout: UPLOAD_TIMEOUT_MS,
    onUploadProgress,
  });
  return data;
};

/**
 * Live percentage of an upload that is still being processed.
 * @param {string} jobId
 * @returns {Promise<{percent: number, detail: string, done: boolean, error: string|null}>}
 */
export const fetchUploadProgress = async (jobId) => {
  const { data } = await apiClient.get(`/progress/${encodeURIComponent(jobId)}`, { timeout: 5000 });
  return data;
};

/**
 * Fetch a single processed session by id.
 * @param {string} id
 * @returns {Promise<Object>}
 */
export const fetchSession = async (id) => {
  const { data } = await apiClient.get(`/sessions/${id}`);
  return data;
};

/**
 * Fetch the current user's session history (paginated).
 * @param {Object} opts - { page, limit }
 * @returns {Promise<{ sessions: Object[], pagination: Object }>}
 */
export const fetchSessions = async (opts = {}) => {
  const { page = 1, limit = 12 } = opts;
  const { data } = await apiClient.get('/sessions', { params: { page, limit } });
  return data;
};

/** -------------------- Library / RAG search API -------------------- */

/**
 * Save a generated image into the searchable library with labels.
 * @param {Object} payload
 * @param {File} payload.file
 * @param {string} payload.name
 * @param {string} payload.description
 * @param {string|number} payload.latitude
 * @param {string|number} payload.longitude
 * @param {string} payload.date
 */
export const saveImage = async ({
  file,
  name,
  description,
  latitude,
  longitude,
  date,
  onUploadProgress,
}) => {
  const form = new FormData();
  form.append('file', file);
  form.append('name', name);
  form.append('description', description || '');
  if (latitude !== '' && latitude != null) form.append('latitude', latitude);
  if (longitude !== '' && longitude != null) form.append('longitude', longitude);
  if (date) form.append('date', date);

  const { data } = await apiClient.post('/images', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: UPLOAD_TIMEOUT_MS,
    onUploadProgress,
  });
  return data;
};

/**
 * List all saved library images for the current user.
 */
export const fetchLibraryImages = async () => {
  const { data } = await apiClient.get('/images');
  return data;
};

/**
 * Semantic (RAG) search over saved images.
 * @param {string} query
 * @returns {Promise<{ query: string, response: string, matches: Object[] }>}
 */
export const searchImages = async (query) => {
  const { data } = await apiClient.post('/search', { query });
  return data;
};

/**
 * Download a saved image as a blob (auth is attached by the interceptor).
 * @param {string} id
 */
export const downloadImageBlob = async (id) => {
  const { data } = await apiClient.get(`/images/${id}/download`, {
    responseType: 'blob',
  });
  return data;
};

/**
 * Download the detected-tree coordinate list for a processed session or a
 * library image, as CSV or GeoJSON (auth is attached by the interceptor).
 * @param {Object} target  { sessionId } or { imageId }
 * @param {'csv'|'geojson'} format
 */
export const exportTreesBlob = async ({ sessionId, imageId }, format = 'csv') => {
  const base = sessionId ? `/sessions/${sessionId}` : `/images/${imageId}`;
  const { data } = await apiClient.get(`${base}/trees.${format}`, {
    responseType: 'blob',
    timeout: 5 * 60 * 1000,
  });
  return data;
};

/**
 * Per-tree review data: every detection box (in preview pixels) plus the
 * confidence split and the edits already saved for this session.
 * @param {string} id session id
 */
export const fetchSessionTrees = async (id) => {
  const { data } = await apiClient.get(`/sessions/${id}/trees`, { timeout: 5 * 60 * 1000 });
  return data;
};

/**
 * Persist the operator's review. Removed entries are detection ids; added boxes
 * are in preview pixels and get converted to image pixels by the backend.
 * @param {string} id session id
 * @param {{removed: number[], added: number[][]}} payload
 */
export const saveSessionTrees = async (id, payload) => {
  const { data } = await apiClient.patch(`/sessions/${id}/trees`, payload, {
    timeout: 5 * 60 * 1000,
  });
  return data;
};

/**
 * Per-tree review data for a saved library image. Same shape as the session
 * review: detection boxes in preview pixels, confidence split and saved edits.
 * @param {string} id library image id
 */
export const fetchLibraryTrees = async (id) => {
  const { data } = await apiClient.get(`/images/${id}/trees`, {
    timeout: 5 * 60 * 1000,
  });
  return data;
};

/**
 * Persist the operator's review for a saved library image.
 * @param {string} id library image id
 * @param {{removed: number[], added: number[][]}} payload
 */
export const saveLibraryTrees = async (id, payload) => {
  const { data } = await apiClient.patch(`/images/${id}/trees`, payload, {
    timeout: 5 * 60 * 1000,
  });
  return data;
};

/** -------------------- Photo metadata API -------------------- */

/**
 * Extract metadata from a file without uploading it to the library.
 * Used to prefill the date/GPS fields in the save form.
 * @param {File} file
 * @returns {Promise<Object>} { capture_date, latitude, longitude, ... }
 */
export const extractPhotoMetadata = async (file) => {
  const form = new FormData();
  form.append('file', file);
  const { data } = await apiClient.post('/metadata/extract', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 60000,
  });
  return data;
};

/**
 * List the photos indexed in the metadata store.
 */
export const fetchPhotoMetadata = async (params = {}) => {
  const { data } = await apiClient.get('/metadata/photos', { params });
  return data;
};

export const fetchPhotoMetadataById = async (id) => {
  const { data } = await apiClient.get(`/metadata/photos/${id}`);
  return data;
};

/** -------------------- Comparison API -------------------- */

/**
 * Compare two freshly uploaded photos.
 */
export const comparePhotos = async ({
  pastFile,
  currentFile,
  pastDate,
  currentDate,
  pastLabel,
  currentLabel,
}) => {
  const form = new FormData();
  form.append('past_file', pastFile);
  form.append('current_file', currentFile);
  if (pastDate) form.append('past_date', pastDate);
  if (currentDate) form.append('current_date', currentDate);
  if (pastLabel) form.append('past_label', pastLabel);
  if (currentLabel) form.append('current_label', currentLabel);

  const { data } = await apiClient.post('/compare/photos', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 300000,
  });
  return data;
};

/**
 * Compare two library images.
 */
export const compareLibraryPair = async ({ pastId, currentId }) => {
  const { data } = await apiClient.post(
    '/compare/library',
    { pastId, currentId },
    { timeout: 600000 },
  );
  return data;
};

/**
 * Library images grouped by capture year.
 */
export const fetchLibraryDatasets = async () => {
  const { data } = await apiClient.get('/compare/datasets');
  return data;
};

/**
 * Compare the whole dataset for two years (or explicit id lists).
 */
export const compareDataset = async ({ pastYear, currentYear, pastIds, currentIds }) => {
  const { data } = await apiClient.post(
    '/compare/dataset',
    { pastYear, currentYear, pastIds, currentIds },
    { timeout: 600000 },
  );
  return data;
};

/**
 * Run the comparer on the two bundled sample crops (2025 real + synthetic 2026).
 */
export const compareSamples = async () => {
  const { data } = await apiClient.post('/samples/compare', {}, { timeout: 600000 });
  return data;
};

export const fetchSampleInfo = async () => {
  const { data } = await apiClient.get('/samples');
  return data;
};

export const fetchComparisonHistory = async (limit = 10) => {
  const { data } = await apiClient.get('/compare/history', { params: { limit } });
  return data;
};

/** -------------------- Assistant API -------------------- */

export const fetchAssistantStatus = async () => {
  const { data } = await apiClient.get('/assistant/status', { timeout: 30000 });
  return data;
};

export const fetchAssistantTools = async () => {
  const { data } = await apiClient.get('/assistant/tools');
  return data;
};

/**
 * Send the whole conversation to the local model (the backend keeps the tools).
 */
export const sendAssistantMessage = async ({ messages, message, model, attachments }) => {
  const { data } = await apiClient.post(
    '/assistant/chat',
    { messages, message, model, attachments },
    { timeout: 600000 },
  );
  return data;
};

export default apiClient;
