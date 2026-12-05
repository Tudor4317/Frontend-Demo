# Tree Detection — frontend demo

A self-contained demo of the Tree Detection UI. **No backend is required**:
`src/demo/demoServer.js` answers the small set of API calls the interface uses,
and `src/demo/demoData.js` holds the seeded photos, comparison, assistant chats
and credentials.

## Run

### Windows
Double-click **`start-frontend.cmd`**, or run it from Command Prompt:

```bat
cd tree-sense-demo
start-frontend.cmd
```

It checks Node/npm, installs dependencies the first time, starts Vite on port
5174 and opens the browser.

### macOS / Linux

```bash
cd tree-sense-demo
npm install
npm run dev -- --port 5174
# or: ./run-demo.sh
```

Open <http://127.0.0.1:5174>.

## Demo credentials

```
email:    demo@treesense.app
password: treehugger
```

The login form is pre-filled — press **Sign in**.

## What is seeded

- **3 library photos**
  - North ridge · 2025 — 79 trees
  - North ridge · 2026 — 71 trees
  - East clearing · 2026 — 36 trees
- **Comparison** — the Compare tab opens on a 2025/2026 comparison:
  79 → 71 trees, 8 missing, 71 matched, 12 plantable spots, with rendered
  past/current overlays.
- **Assistant** — two seeded conversations. The main one has two user
  questions and two detailed assistant answers (tree totals and GPS/date
  checks).
- **Semantic search** — try `north ridge`, `2026`, `clearing`, `forest` or
  `gps`.
- **Editing** — the Edit button on a library card opens the synthetic tree
  review and lets you exclude/add trees and save.
- **Upload** — the upload form adds a photo to the in-memory library and runs
  the same save flow as the real app.

Uploads are kept in memory, so a page reload restores the three seeded photos
(the other demo data is static).
