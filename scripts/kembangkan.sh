#!/usr/bin/env bash
# Jalankan server dan tampilan sekaligus untuk pengembangan. Ctrl+C menghentikan keduanya.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -d node_modules ] || npm ci
trap 'kill 0' EXIT
npm run server &
npm run web
