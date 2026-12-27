#!/usr/bin/env bash
# Uji alur lewat peramban, dan percobaan serangan, di container sementara. Data yang sedang dipakai tidak tersentuh.
# Butuh Chromium: npx playwright-core install chromium, atau isi PERAMBAN dengan jalur berkasnya.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -d node_modules ] || npm ci

export COMPOSE_PROJECT_NAME="${NAMA_UJI:-unical-etalase-uji}" PORT="${PORT_UJI:-18850}"
export ALAMAT="http://localhost:$PORT" ADMIN=uji-admin SANDI
SANDI="$(head -c 18 /dev/urandom | base64 | tr '+/' '-_')"
trap 'docker compose down --volumes --rmi local --timeout 5 >/dev/null 2>&1' EXIT

docker compose up --build --detach --wait
docker compose exec -T unical node server/src/cli.ts buat-admin "$ADMIN" "Admin Uji" <<<"$SANDI"
node --test --test-concurrency=1 --test-reporter=spec "${@:-e2e/*.test.*}"
