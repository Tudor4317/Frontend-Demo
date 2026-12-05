import {
  DEMO_ASSISTANT_STATUS,
  DEMO_CLEAN_IMAGES,
  DEMO_COMPARE_RESULT,
  DEMO_CREDENTIALS,
  DEMO_DATASET_RESULT,
  DEMO_DATASETS,
  DEMO_IMAGES,
  DEMO_TOKEN,
  DEMO_USER,
  demoAssistantReply,
} from './demoData.js';

/**
 * Axios adapter that answers every API call locally.
 *
 * The demo has no backend: this is the implementation of the small subset of
 * the API the frontend actually uses. Uploads are kept in memory, so the demo
 * stays interactive (you can add a photo and immediately search/filter it).
 */

let library = DEMO_IMAGES.map((image) => ({ ...image }));

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function reply(config, data, status = 200) {
  return {
    data,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    headers: {},
    config,
    request: {},
  };
}

function reject(config, status, message) {
  const error = new Error(message);
  error.config = config;
  error.response = {
    data: { message, detail: message },
    status,
    statusText: 'Error',
    headers: {},
    config,
  };
  return Promise.reject(error);
}

function jsonBody(config) {
  if (!config.data) return {};
  if (typeof config.data === 'string') {
    try {
      return JSON.parse(config.data);
    } catch {
      return {};
    }
  }
  return config.data;
}

function formBody(config) {
  return config.data instanceof FormData ? config.data : null;
}

function pathOf(config) {
  const raw = `${config.baseURL || ''}${config.url || ''}`;
  const withoutOrigin = raw.replace(/^https?:\/\/[^/]+/i, '');
  return withoutOrigin.split('?')[0].replace(/^\/api/, '') || '/';
}

function hashSeed(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function rng(seed) {
  let value = seed;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function findImage(id) {
  return library.find((image) => image.id === id);
}

function makeTreeReview(image) {
  const total = Math.max(1, Math.min(Number(image.treeCount) || 48, 120));
  const random = rng(hashSeed(image.id));
  const detections = Array.from({ length: total }, (_, index) => {
    const width = 24 + random() * 42;
    const height = 24 + random() * 42;
    const cx = 40 + random() * 1320;
    const cy = 40 + random() * 1320;
    const xmin = Math.max(0, Math.min(1400 - width, cx - width / 2));
    const ymin = Math.max(0, Math.min(1400 - height, cy - height / 2));
    return {
      id: index,
      xmin: Math.round(xmin * 10) / 10,
      ymin: Math.round(ymin * 10) / 10,
      xmax: Math.round((xmin + width) * 10) / 10,
      ymax: Math.round((ymin + height) * 10) / 10,
      confidence: random() < 0.12 ? 'review' : 'confirmed',
    };
  });
  return {
    editable: true,
    imageUrl: DEMO_CLEAN_IMAGES[image.id] || image.processedImageUrl,
    width: 1400,
    height: 1400,
    treeCount: total,
    detections,
    removed: image.removedIds || [],
    added: image.addedBoxes || [],
    edited: Boolean(image.metadata?.treeEdits),
  };
}

function makeUploadedImage(form) {
  const file = form.get('file');
  const name = String(form.get('name') || file?.name || 'Untitled photo').trim();
  const description = String(form.get('description') || '').trim();
  const url = file ? URL.createObjectURL(file) : '/demo/plot-2025.jpg';
  const stamp = new Date();
  const date = stamp.toISOString().slice(0, 10);
  const treeCount = 42 + ((name.length * 7) % 48);
  const id = `demo-upload-${Date.now()}`;

  return {
    id,
    name,
    description,
    date,
    captureDate: date,
    latitude: 45.46539,
    longitude: 24.9097,
    treeCount,
    processedImageUrl: url,
    thumbnailUrl: url,
    metadata: {
      treeCount,
      imageWidth: 1400,
      imageHeight: 1400,
      averageConfidence: 0.71,
      model: 'DeepForest + vegetation fusion',
      captureDate: date,
      latitude: 45.46539,
      longitude: 24.9097,
      gsd: 0.0074,
      crs: 'EPSG:32635',
    },
    createdAt: stamp.toISOString(),
  };
}

function treeCsv(image) {
  const rows = ['id,x,y,latitude,longitude'];
  const review = makeTreeReview(image);
  review.detections.slice(0, 8).forEach((detection, index) => {
    rows.push(
      `${index},${Math.round((detection.xmin + detection.xmax) / 2)},${Math.round(
        (detection.ymin + detection.ymax) / 2,
      )},45.46539,24.90970`,
    );
  });
  return rows.join('\n');
}

function treeGeoJson(image) {
  const review = makeTreeReview(image);
  return JSON.stringify({
    type: 'FeatureCollection',
    features: review.detections.slice(0, 8).map((detection, index) => ({
      type: 'Feature',
      properties: { id: index, confidence: detection.confidence },
      geometry: { type: 'Point', coordinates: [24.9097, 45.46539] },
    })),
  });
}

export async function demoAdapter(config) {
  const method = (config.method || 'get').toLowerCase();
  const path = pathOf(config);
  const body = jsonBody(config);
  const form = formBody(config);

  await wait(120);

  /* ------------------------------- auth ------------------------------- */
  if (method === 'post' && path === '/auth/login') {
    await wait(500);
    const email = String(body.email || '')
      .trim()
      .toLowerCase();
    const password = String(body.password || '');
    if (email !== DEMO_CREDENTIALS.email || password !== DEMO_CREDENTIALS.password) {
      return reject(
        config,
        401,
        `Use the demo credentials: ${DEMO_CREDENTIALS.email} / ${DEMO_CREDENTIALS.password}`,
      );
    }
    return reply(config, { token: DEMO_TOKEN, user: DEMO_USER });
  }

  if (method === 'post' && path === '/auth/signup') {
    await wait(500);
    return reply(config, {
      token: DEMO_TOKEN,
      user: {
        ...DEMO_USER,
        name: body.name || DEMO_USER.name,
        email: body.email || DEMO_USER.email,
      },
    });
  }

  if (method === 'get' && path === '/auth/me') {
    return reply(config, { user: DEMO_USER });
  }

  /* ------------------------------ library ----------------------------- */
  if (method === 'get' && path === '/images') {
    return reply(config, { images: library });
  }

  if (method === 'post' && path === '/images') {
    await wait(1400);
    const uploaded = makeUploadedImage(form || new FormData());
    library = [uploaded, ...library];
    return reply(config, uploaded);
  }

  if (method === 'post' && path === '/search') {
    const query = String(body.query || '').trim();
    const lower = query.toLowerCase();
    let pool = library;
    if (lower.includes('2025')) pool = pool.filter((image) => image.date?.startsWith('2025'));
    if (lower.includes('2026')) pool = pool.filter((image) => image.date?.startsWith('2026'));
    if (lower.includes('ridge') || lower.includes('north')) {
      pool = pool.filter((image) => image.name.toLowerCase().includes('ridge'));
    }
    if (lower.includes('clear')) {
      pool = pool.filter((image) => image.name.toLowerCase().includes('clear'));
    }
    if (!pool.length) pool = library;

    const matches = pool.slice(0, 8).map((image, index) => ({
      ...image,
      score: Math.max(0.61, 0.94 - index * 0.07),
    }));
    return reply(config, {
      query,
      response: '',
      matches,
    });
  }

  const imageMatch = path.match(/^\/images\/([^/]+)(?:\/(.*))?$/);
  if (imageMatch) {
    const image = findImage(decodeURIComponent(imageMatch[1]));
    const rest = imageMatch[2] || '';
    if (!image) return reject(config, 404, 'Demo image not found.');

    if (method === 'get' && rest === 'download') {
      try {
        const response = await fetch(image.processedImageUrl);
        const blob = await response.blob();
        return reply(config, blob);
      } catch {
        return reply(config, new Blob([], { type: 'image/jpeg' }));
      }
    }

    if (method === 'get' && rest === 'trees.csv') {
      return reply(config, new Blob([treeCsv(image)], { type: 'text/csv' }));
    }
    if (method === 'get' && rest === 'trees.geojson') {
      return reply(config, new Blob([treeGeoJson(image)], { type: 'application/geo+json' }));
    }

    if (method === 'get' && rest === 'trees') {
      return reply(config, makeTreeReview(image));
    }

    if (method === 'patch' && rest === 'trees') {
      const removed = Array.isArray(body.removed) ? body.removed : [];
      const added = Array.isArray(body.added) ? body.added : [];
      const review = makeTreeReview(image);
      const treeCount = Math.max(0, review.detections.length - removed.length + added.length);
      image.treeCount = treeCount;
      image.metadata = { ...image.metadata, treeCount };
      image.removedIds = removed;
      image.addedBoxes = added;
      return reply(config, {
        ...review,
        removed,
        added,
        treeCount,
        edited: true,
      });
    }
  }

  if (method === 'post' && path === '/metadata/extract') {
    const file = form?.get('file');
    const stamp = new Date(file?.lastModified || Date.now());
    return reply(config, {
      capture_date: stamp.toISOString().slice(0, 10),
      latitude: 45.46539,
      longitude: 24.9097,
      gsd: 0.0074,
      crs: 'EPSG:32635',
    });
  }

  /* ----------------------------- comparison --------------------------- */
  if (method === 'post' && path.startsWith('/compare/')) {
    await wait(1600);
    return reply(config, path === '/compare/dataset' ? DEMO_DATASET_RESULT : DEMO_COMPARE_RESULT);
  }
  if (method === 'post' && path === '/samples/compare') {
    await wait(1600);
    return reply(config, DEMO_COMPARE_RESULT);
  }
  if (method === 'get' && path === '/compare/datasets') {
    return reply(config, DEMO_DATASETS);
  }
  if (method === 'get' && path === '/compare/history') {
    return reply(config, { comparisons: [] });
  }

  /* ------------------------------ assistant --------------------------- */
  if (method === 'get' && path === '/assistant/status') {
    return reply(config, {
      ...DEMO_ASSISTANT_STATUS,
      photoCount: library.length,
      libraryCount: library.length,
    });
  }
  if (method === 'get' && path === '/assistant/tools') {
    return reply(config, { tools: DEMO_ASSISTANT_STATUS.tools });
  }
  if (method === 'post' && path === '/assistant/chat') {
    await wait(900);
    const message =
      body.message ||
      [...(body.messages || [])].reverse().find((entry) => entry.role === 'user')?.content ||
      '';
    return reply(config, {
      message: demoAssistantReply(message),
      model: DEMO_ASSISTANT_STATUS.model,
      toolCalls: [],
      reasoning: [],
      photos: [],
      usage: { completionTokens: 64 },
      rounds: 1,
    });
  }

  return reject(config, 404, `Demo endpoint not implemented: ${method.toUpperCase()} ${path}`);
}
