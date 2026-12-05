#!/usr/bin/env bash
# Start the frontend-only demo (no backend required).
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules ] || npm install
exec npm run dev -- --host 0.0.0.0 --port 5174
