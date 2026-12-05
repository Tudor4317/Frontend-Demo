/**
 * Static data for the standalone frontend demo.
 *
 * The demo runs entirely in the browser: these objects are served by the mock
 * API in `demoServer.js`, and the assistant history is seeded into
 * localStorage by `installDemo.js`.
 */

export const DEMO_CREDENTIALS = {
  email: 'demo@treesense.app',
  password: 'treehugger',
};

export const DEMO_USER = {
  id: 'demo-user',
  name: 'Demo Ranger',
  email: DEMO_CREDENTIALS.email,
};

export const DEMO_TOKEN = 'demo-token';

export const DEMO_IMAGES = [
  {
    id: 'demo-north-2025',
    name: 'North ridge · 2025',
    description: 'Dense pine stand along the northern ridge, surveyed in early summer.',
    date: '2025-06-14',
    captureDate: '2025-06-14',
    latitude: 45.46539,
    longitude: 24.9097,
    treeCount: 79,
    processedImageUrl: '/demo/plot-2025.jpg',
    thumbnailUrl: '/demo/plot-2025-thumb.jpg',
    metadata: {
      treeCount: 79,
      imageWidth: 1400,
      imageHeight: 1400,
      averageConfidence: 0.767,
      model: 'DeepForest + vegetation fusion',
      captureDate: '2025-06-14',
      latitude: 45.46539,
      longitude: 24.9097,
      gsd: 0.0074,
      crs: 'EPSG:32635',
    },
    createdAt: '2025-06-14T09:20:00Z',
  },
  {
    id: 'demo-north-2026',
    name: 'North ridge · 2026',
    description: 'The same pine stand two seasons later; a few trees were lost at the edge.',
    date: '2026-06-02',
    captureDate: '2026-06-02',
    latitude: 45.46539,
    longitude: 24.9097,
    treeCount: 71,
    processedImageUrl: '/demo/plot-2026.jpg',
    thumbnailUrl: '/demo/plot-2026-thumb.jpg',
    metadata: {
      treeCount: 71,
      imageWidth: 1400,
      imageHeight: 1400,
      averageConfidence: 0.742,
      model: 'DeepForest + vegetation fusion',
      captureDate: '2026-06-02',
      latitude: 45.46539,
      longitude: 24.9097,
      gsd: 0.0074,
      crs: 'EPSG:32635',
    },
    createdAt: '2026-06-02T08:45:00Z',
  },
  {
    id: 'demo-east-clearing',
    name: 'East clearing · 2026',
    description: 'Open clearing used as a reference plot for the planting programme.',
    date: '2026-04-11',
    captureDate: '2026-04-11',
    latitude: 45.46312,
    longitude: 24.91248,
    treeCount: 36,
    processedImageUrl: '/demo/east-clearing.jpg',
    thumbnailUrl: '/demo/east-clearing-thumb.jpg',
    metadata: {
      treeCount: 36,
      imageWidth: 1400,
      imageHeight: 1400,
      averageConfidence: 0.681,
      model: 'DeepForest + vegetation fusion',
      captureDate: '2026-04-11',
      latitude: 45.46312,
      longitude: 24.91248,
      gsd: 0.0074,
      crs: 'EPSG:32635',
    },
    createdAt: '2026-04-11T14:10:00Z',
  },
];

/** Clean (unannotated) previews handed to the tree reviewer. */
export const DEMO_CLEAN_IMAGES = {
  'demo-north-2025': '/demo/plot-2025-clean.jpg',
  'demo-north-2026': '/demo/plot-2026-clean.jpg',
  'demo-east-clearing': '/demo/east-clearing-clean.jpg',
};

const missingSpots = [
  { x: 310, y: 420, lat: 45.465426, lon: 24.909645, confidence: 'low' },
  { x: 355, y: 610, lat: 45.465424, lon: 24.909658, confidence: 'low' },
  { x: 460, y: 540, lat: 45.465402, lon: 24.909686, confidence: 'medium' },
  { x: 505, y: 380, lat: 45.465402, lon: 24.909671, confidence: 'high' },
  { x: 620, y: 720, lat: 45.465388, lon: 24.909774, confidence: 'medium' },
  { x: 700, y: 520, lat: 45.465382, lon: 24.909695, confidence: 'high' },
  { x: 780, y: 640, lat: 45.465375, lon: 24.909686, confidence: 'low' },
  { x: 880, y: 760, lat: 45.465359, lon: 24.909726, confidence: 'high' },
];

const plantableSpots = [
  { x: 310, y: 420, lat: 45.465426, lon: 24.909645, reason: 'replant' },
  { x: 355, y: 610, lat: 45.465424, lon: 24.909658, reason: 'replant' },
  { x: 460, y: 540, lat: 45.465402, lon: 24.909686, reason: 'replant' },
  { x: 505, y: 380, lat: 45.465402, lon: 24.909671, reason: 'replant' },
  { x: 620, y: 720, lat: 45.465388, lon: 24.909774, reason: 'replant' },
  { x: 700, y: 520, lat: 45.465382, lon: 24.909695, reason: 'replant' },
  { x: 780, y: 640, lat: 45.465375, lon: 24.909686, reason: 'replant' },
  { x: 880, y: 760, lat: 45.465359, lon: 24.909726, reason: 'replant' },
  { x: 1010, y: 430, lat: 45.465353, lon: 24.909752, reason: 'gap' },
  { x: 1080, y: 820, lat: 45.465439, lon: 24.909672, reason: 'gap' },
  { x: 245, y: 860, lat: 45.465441, lon: 24.909615, reason: 'gap' },
  { x: 1120, y: 560, lat: 45.465411, lon: 24.909831, reason: 'gap' },
];

export const DEMO_COMPARE_RESULT = {
  mode: 'photos',
  past: {
    label: '2025',
    name: 'North ridge · 2025',
    captureDate: '2025-06-14',
    treeCount: 79,
    width: 1400,
    height: 1400,
    georeferenced: true,
    bounds: [24.909, 45.465, 24.9105, 45.466],
    gsd: 0.0074,
  },
  current: {
    label: '2026',
    name: 'North ridge · 2026',
    captureDate: '2026-06-02',
    treeCount: 71,
    width: 1400,
    height: 1400,
    georeferenced: true,
    bounds: [24.909, 45.465, 24.9105, 45.466],
    gsd: 0.0074,
  },
  treesPast: 79,
  treesCurrent: 71,
  matchedCount: 71,
  missingCount: 8,
  newCount: 0,
  survivalRate: 0.8987,
  pairedTreesPast: 79,
  coverage: 1,
  missing: missingSpots,
  new: [],
  missingConfidence: { high: 3, medium: 2, low: 3 },
  plantable: {
    count: 12,
    areaM2: 21.21,
    gapCount: 4,
    replantCount: 8,
    spots: plantableSpots,
  },
  alignment: {
    method: 'georef',
    label: 'Georeferenced alignment (exact coordinates)',
    tolerancePx: 12,
    toleranceM: 0.09,
    inliers: 71,
  },
  chart: {
    labels: ['2025', '2026', 'Missing', 'New', 'Plantable'],
    values: [79, 71, 8, 0, 12],
  },
  overlayUrl: '/demo/compare-past.jpg',
  currentOverlayUrl: '/demo/compare-current.jpg',
  summary:
    'Between 2025 and 2026, 8 of 79 trees disappeared at the northern ridge; 12 planting spots were found.',
};

export const DEMO_DATASET_RESULT = {
  ...DEMO_COMPARE_RESULT,
  mode: 'dataset',
  pairs: [
    {
      past: { name: 'North ridge · 2025' },
      current: { name: 'North ridge · 2026' },
      treesPast: 79,
      treesCurrent: 71,
      missingCount: 8,
    },
  ],
  unpaired: { past: [], current: [] },
};

export const DEMO_DATASETS = {
  datasets: [
    {
      year: 2025,
      imageCount: 1,
      treeCount: 79,
      images: DEMO_IMAGES.filter((image) => image.date?.startsWith('2025')),
    },
    {
      year: 2026,
      imageCount: 2,
      treeCount: 107,
      images: DEMO_IMAGES.filter((image) => image.date?.startsWith('2026')),
    },
  ],
};

export const DEMO_ASSISTANT_STATUS = {
  model: 'demo-forest-7b',
  configuredModel: 'demo-forest-7b',
  reachable: true,
  thinking: true,
  guardrails: true,
  maxAttachments: 8,
  photoCount: DEMO_IMAGES.length,
  libraryCount: DEMO_IMAGES.length,
  tools: ['library_search', 'compare_years', 'tree_counts', 'photo_metadata', 'weather_for_photo'],
  weather: { available: true },
  quickActions: [
    'How many trees are in the library?',
    'Summarise the 2025 and 2026 surveys.',
    'Which photos are missing GPS?',
  ],
};

const now = Date.now();

export const DEMO_CHATS = [
  {
    id: 'demo-chat-1',
    title: 'Tree counts and coordinates',
    createdAt: now - 1000 * 60 * 42,
    updatedAt: now - 1000 * 60 * 5,
    messages: [
      {
        role: 'assistant',
        content:
          'Ask about the capture dates, coordinates and tree counts of your photos. Attach a library image with + to review its trees, or ask for a comparison between two datasets.',
        toolCalls: [],
        reasoning: [],
        photos: [],
        ts: now - 1000 * 60 * 42,
      },
      {
        role: 'user',
        content: 'How many trees are in my library, and which year has the most?',
        ts: now - 1000 * 60 * 12,
      },
      {
        role: 'assistant',
        content:
          'Your demo library has three images and 186 detected trees in total.\n\n• North ridge · 2025 — 79 trees\n• North ridge · 2026 — 71 trees\n• East clearing · 2026 — 36 trees\n\n2025 currently has the highest single-image count, while 2026 covers two plots.',
        model: 'demo-forest-7b',
        toolCalls: [
          {
            name: 'tree_counts',
            arguments: { scope: 'library' },
            summary: 'Counted trees across the 3 saved images.',
          },
        ],
        reasoning: [],
        photos: [],
        usage: { completionTokens: 96 },
        rounds: 1,
        ts: now - 1000 * 60 * 11,
      },
      {
        role: 'user',
        content: 'Do all three photos have coordinates and capture dates?',
        ts: now - 1000 * 60 * 6,
      },
      {
        role: 'assistant',
        content:
          'Yes. All three demo photos have both a capture date and GPS coordinates.\n\n• North ridge · 2025 — 14 Jun 2025, 45.46539, 24.90970\n• North ridge · 2026 — 02 Jun 2026, 45.46539, 24.90970\n• East clearing · 2026 — 11 Apr 2026, 45.46312, 24.91248\n\nThe 2025/2026 pair shares the same coordinates, so the comparer can align them exactly.',
        model: 'demo-forest-7b',
        toolCalls: [
          {
            name: 'photo_metadata',
            arguments: { limit: 3 },
            summary: 'Read capture dates and coordinates for the library.',
          },
        ],
        reasoning: [],
        photos: [],
        usage: { completionTokens: 104 },
        rounds: 1,
        ts: now - 1000 * 60 * 5,
      },
    ],
  },
  {
    id: 'demo-chat-2',
    title: '2025 vs 2026 comparison',
    createdAt: now - 1000 * 60 * 60 * 26,
    updatedAt: now - 1000 * 60 * 60 * 25,
    messages: [
      {
        role: 'assistant',
        content: 'Start a new conversation or open Compare to see the full report.',
        toolCalls: [],
        reasoning: [],
        photos: [],
        ts: now - 1000 * 60 * 60 * 26,
      },
      {
        role: 'user',
        content: 'What changed at the north ridge between the two surveys?',
        ts: now - 1000 * 60 * 60 * 25,
      },
      {
        role: 'assistant',
        content:
          'The 2025 image has 79 trees and the 2026 image has 71, so 8 trees are missing and 71 matched. The report also proposes 12 plantable spots, covering roughly 21.2 m².',
        model: 'demo-forest-7b',
        toolCalls: [
          {
            name: 'compare_years',
            arguments: { past: 2025, current: 2026 },
            summary: 'Compared the two north-ridge surveys.',
          },
        ],
        reasoning: [],
        photos: [],
        usage: { completionTokens: 82 },
        rounds: 1,
        ts: now - 1000 * 60 * 60 * 25,
      },
    ],
  },
];

/** Keep the demo's mock answers deterministic and on-topic. */
export function demoAssistantReply(message) {
  const text = String(message || '').toLowerCase();
  if (text.includes('compare') || text.includes('missing') || text.includes('changed')) {
    return 'In the demo comparison, 79 trees were found in 2025 and 71 in 2026. Eight trees are missing, 71 matched, and the report suggests 12 plantable spots (about 21.2 m²). Open the Compare tab to see the overlay.';
  }
  if (text.includes('gps') || text.includes('coordinate') || text.includes('location')) {
    return 'All three demo photos have GPS coordinates. The two north-ridge images share 45.46539, 24.90970, so they align exactly; the east clearing is at 45.46312, 24.91248.';
  }
  if (
    text.includes('date') ||
    text.includes('year') ||
    text.includes('2025') ||
    text.includes('2026')
  ) {
    return 'The library contains a 14 Jun 2025 survey, a 2 Jun 2026 survey, and an 11 Apr 2026 clearing. The 2025 image has 79 trees and the 2026 ridge image has 71.';
  }
  if (text.includes('tree') || text.includes('count')) {
    return 'Your demo library has 3 images and 186 detected trees: 79 at the north ridge in 2025, 71 at the same ridge in 2026, and 36 in the east clearing.';
  }
  return 'This is a frontend-only demo. Try asking about tree counts, capture dates, GPS coordinates, or the 2025–2026 comparison.';
}
